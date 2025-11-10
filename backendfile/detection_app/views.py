# backend/detection_app/views.py

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework import status
from django.http import JsonResponse
import requests # Still needed for potential external API calls, but not direct Roboflow now
from django.conf import settings

# Import your YOLO inference utility
from .utils.yolo_inference import get_yolo_inference, extract_text_from_predictions
from .utils.ocr_match import process_image_bytes, match_medicine_name_by_name
from .utils.google_search import search_medicine_info
from .utils.gemini_analyzer import get_medicine_information_with_gemini, analyze_medicine_text_with_gemini, generate_medicine_summary, get_medicine_details_by_name

# Import your ImageUpload model (if you're using it)
# from .models import ImageUpload

# Import your serializer
from .serializers import ImageInferenceSerializer, ReportSerializer # Assuming this is your main response serializer
from .models import Report

# No longer need API_URL here directly for Roboflow SDK usage

@api_view(['POST', 'OPTIONS'])
@permission_classes([AllowAny])
def predict_medicine(request):
    if 'image' not in request.FILES:
        return JsonResponse({'error': 'No image provided.'}, status=status.HTTP_400_BAD_REQUEST)

    # Get medicine name from request data (optional)
    manual_medicine_name = request.POST.get('medicine_name', '').strip()

    image_file = request.FILES['image']
    if not image_file.name.lower().endswith(('.jpg', '.jpeg', '.png', '.gif')):
        return JsonResponse({'error': 'Invalid file type. Supported: JPG, PNG, GIF.'}, status=status.HTTP_400_BAD_REQUEST)

    if image_file.size > 10 * 1024 * 1024:  # 10MB limit
        return JsonResponse({'error': 'Image too large. Max 10MB.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        # Read the image file into bytes
        image_bytes = image_file.read()

        # Call the YOLO inference utility (optional visual analysis)
        inference_results = get_yolo_inference(image_bytes)

        if "error" in inference_results:
            # Handle errors returned by the inference utility
            return JsonResponse(inference_results, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # Extract text from predictions if there are any
        predictions = inference_results.get('predictions', [])
        if predictions:
            predictions_with_text = extract_text_from_predictions(image_bytes, predictions)
            if isinstance(predictions_with_text, dict) and "error" in predictions_with_text:
                # OCR failed, but continue with original predictions
                print(f"OCR failed: {predictions_with_text['error']}")
            else:
                inference_results['predictions'] = predictions_with_text

        # Simple authenticity check based on predictions
        # This is a basic implementation - can be enhanced with more sophisticated logic
        is_counterfeit = False
        confidence_score = 0.0
        message = "Analysis completed."

        if predictions:
            # Calculate average confidence
            confidences = [p.get('confidence', 0) for p in predictions]
            avg_confidence = sum(confidences) / len(confidences) if confidences else 0
            confidence_score = avg_confidence

            # Basic counterfeit detection logic
            # If no high-confidence detections or very few detections, might be suspicious
            high_conf_predictions = [p for p in predictions if p.get('confidence', 0) > 70]
            if len(high_conf_predictions) == 0:
                is_counterfeit = True
                message = "Warning: No clear medicine detections found. High probability of being counterfeit or invalid image."
            elif len(predictions) < 2:
                is_counterfeit = True
                message = "Warning: Limited detections found. May indicate counterfeit or poor quality image."
            else:
                is_counterfeit = False
                message = "Result: Detections found. Appears to be authentic medicine packaging."
        else:
            is_counterfeit = True
            confidence_score = 0.0
            message = "Warning: No medicine detections found. High probability of being counterfeit or invalid image."

        # Add authenticity results to response
        inference_results['is_counterfeit'] = is_counterfeit
        inference_results['confidence_score'] = confidence_score
        inference_results['message'] = message

        # Run OCR + Excel matching and attach results
        try:
            ocr_match = process_image_bytes(image_bytes)
            inference_results['ocr_extracted'] = ocr_match.get('extracted', {})
            inference_results['excel_matches'] = ocr_match.get('matches', [])
            inference_results['excel_num_matches'] = ocr_match.get('num_matches', 0)
            inference_results['match_strategy'] = ocr_match.get('match_strategy')
            inference_results['verified'] = ocr_match.get('verified', False)
            inference_results['verification_details'] = ocr_match.get('verification_details', {})

            # Update counterfeit status based on verification
            # This logic will be overridden if a manual medicine name is provided.
            if not manual_medicine_name:
                if ocr_match.get('verified', False):
                    inference_results['is_counterfeit'] = False
                    inference_results['message'] = 'Verified: All details matched with medicine dataset.'
                    inference_results['verified_from_excel'] = True
                elif ocr_match.get('num_matches', 0) > 0:
                    inference_results['is_counterfeit'] = False
                    inference_results['message'] = 'Partially verified: Some details matched with medicine dataset.'
                    inference_results['verified_from_excel'] = True
                else:
                    inference_results['verified_from_excel'] = False
                    # Keep the original YOLO-based counterfeit determination

            # If a manual medicine name is provided, it becomes the primary source of truth for authentication.
            if manual_medicine_name:
                try:
                    manual_match = match_medicine_name_by_name(manual_medicine_name)
                    inference_results['manual_medicine_match'] = manual_match
                    inference_results['verified_from_manual_name'] = manual_match.get('verified', False)
                    inference_results['is_counterfeit'] = not manual_match.get('verified', False)
                    inference_results['message'] = f'Authenticated: Medicine "{manual_medicine_name}" found in verified dataset.' if manual_match.get('verified') else f'Not Authenticated: Medicine "{manual_medicine_name}" not found in verified dataset.'
                except Exception as manual_match_err:
                    print(f"Error matching manual medicine name: {manual_match_err}")
                    inference_results['manual_match_error'] = str(manual_match_err)

            # Fetch medicine information using Google Search API and Gemini
            # Prioritize manual medicine name over OCR-extracted name
            ocr_medicine_name = ocr_match.get('extracted', {}).get('Brand Name')
            medicine_name_for_api = manual_medicine_name or ocr_medicine_name  # Use manual if provided, else OCR
            raw_text = ocr_match.get('extracted', {}).get('Raw Text', '')

            # Analyze extracted text with Gemini for structured medicine details
            if raw_text:
                try:
                    print(f"Analyzing extracted text with Gemini API")
                    gemini_structured = analyze_medicine_text_with_gemini(raw_text)
                    if gemini_structured:
                        inference_results['gemini_structured_info'] = gemini_structured
                except Exception as gemini_struct_err:
                    print(f"Error analyzing text with Gemini: {gemini_struct_err}")
                    inference_results['gemini_structured_error'] = str(gemini_struct_err)

                # Generate user-friendly summary from extracted text
                try:
                    print(f"Generating medicine summary with Gemini API")
                    gemini_summary = generate_medicine_summary(raw_text)
                    if gemini_summary:
                        inference_results['gemini_summary'] = gemini_summary
                except Exception as gemini_summary_err:
                    print(f"Error generating summary with Gemini: {gemini_summary_err}")
                    inference_results['gemini_summary_error'] = str(gemini_summary_err)

            if medicine_name_for_api:
                try:
                    medicine_info = search_medicine_info(medicine_name_for_api)
                    if medicine_info:
                        inference_results['medicine_info'] = medicine_info
                except Exception as search_err:
                    print(f"Error fetching medicine info: {search_err}")
                    inference_results['medicine_info_error'] = str(search_err)

                try:
                    print(f"Getting detailed medicine information using Gemini API for: {medicine_name_for_api}")
                    gemini_details = get_medicine_details_by_name(medicine_name_for_api)
                    if gemini_details:
                        inference_results['gemini_medicine_details'] = gemini_details
                except Exception as gemini_detail_err:
                    print(f"Error fetching Gemini medicine details: {gemini_detail_err}")
                    inference_results['gemini_medicine_details_error'] = str(gemini_detail_err)

                # Get additional medicine information using Gemini API based on expiry date
                expiry_date = ocr_match.get('extracted', {}).get('Date of expiry')
                if expiry_date:
                    try:
                        print(f"Getting medicine information using the Gemini API for expiry date: {expiry_date}")
                        gemini_info = get_medicine_information_with_gemini(expiry_date)
                        if gemini_info:
                            inference_results['gemini_medicine_info'] = gemini_info
                    except Exception as gemini_err:
                        print(f"Error fetching Gemini medicine info: {gemini_err}")
                        inference_results['gemini_medicine_info_error'] = str(gemini_err)
                else:
                    print("No expiry date found, skipping Gemini API call")
        except Exception as ocr_err:
            # Don't fail the whole request if OCR/matching fails
            inference_results['ocr_error'] = str(ocr_err)

        # Optional: Log to database
        # Make sure ImageUpload model is correctly defined and handles JSONField for prediction_result
        # upload_log = ImageUpload.objects.create(
        #     image=image_file, # Note: if saving 'image_file', you might need to handle storage settings
        #     prediction_result=inference_results
        # )

        # Serialize the results before returning
        # Assuming ImageInferenceSerializer is designed to handle the full Roboflow JSON response
        serializer = ImageInferenceSerializer(data=inference_results)
        if serializer.is_valid():
            return JsonResponse(serializer.data, status=status.HTTP_200_OK)
        else:
            print(f"Serializer errors: {serializer.errors}") # For debugging
            return JsonResponse({'error': 'Failed to serialize prediction results.', 'details': serializer.errors}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    except Exception as e:
        print(f"Unexpected error in predict_medicine view: {e}")
        return JsonResponse({'error': f'Unexpected server error: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_medicine_name(request):
    name = request.data.get('medicine_name') or request.POST.get('medicine_name')
    if not name or not str(name).strip():
        return JsonResponse({'error': 'medicine_name is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        result = match_medicine_name_by_name(str(name).strip())
        return JsonResponse({
            'verified': bool(result.get('verified')),
            'reason': result.get('reason'),
            'matched_row': result.get('matched_row'),
        }, status=status.HTTP_200_OK)
    except Exception as e:
        print(f"Unexpected error in verify_medicine_name: {e}")
        return JsonResponse({'error': f'Unexpected server error: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([AllowAny])
def medicine_info_by_name(request):
    name = request.data.get('medicine_name') or request.POST.get('medicine_name')
    if not name or not str(name).strip():
        return JsonResponse({'error': 'medicine_name is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        info = get_medicine_details_by_name(str(name).strip())
        # Normalize to expected keys for frontend usage block if needed
        resp = {
            'name': info.get('name') or str(name).strip(),
            'description': info.get('description'),
            'uses': info.get('uses'),
            'side_effects': info.get('side_effects'),
            'source': info.get('source'),
            'raw': info,
        }
        return JsonResponse(resp, status=status.HTTP_200_OK)
    except Exception as e:
        print(f"Unexpected error in medicine_info_by_name: {e}")
        return JsonResponse({'error': f'Unexpected server error: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([AllowAny])
def submit_report(request):
    if 'image' not in request.FILES or 'concerns' not in request.POST:
        return JsonResponse({'error': 'Image and concerns are required.'}, status=status.HTTP_400_BAD_REQUEST)

    image_file = request.FILES['image']
    concerns = request.POST['concerns']

    if not image_file.name.lower().endswith(('.jpg', '.jpeg', '.png', '.gif')):
        return JsonResponse({'error': 'Invalid file type. Supported: JPG, PNG, GIF.'}, status=status.HTTP_400_BAD_REQUEST)

    if image_file.size > 10 * 1024 * 1024:  # 10MB limit
        return JsonResponse({'error': 'Image too large. Max 10MB.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        report = Report.objects.create(image=image_file, concerns=concerns)
        serializer = ReportSerializer(report)
        return JsonResponse({'message': 'Report submitted successfully.', 'data': serializer.data}, status=status.HTTP_201_CREATED)
    except Exception as e:
        print(f"Unexpected error in submit_report view: {e}")
        return JsonResponse({'error': f'Unexpected server error: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
