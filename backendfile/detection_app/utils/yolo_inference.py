import os
from ultralytics import YOLO
import numpy as np
import cv2
import easyocr
from .gemini_analyzer import analyze_ocr_bounding_box, analyze_medicine_safety, get_medicine_info

# Load the YOLO model globally
MODEL_PATH = os.path.join(os.path.dirname(__file__), '../../../../best.pt')  # Adjust path to best.pt in root
model = None

try:
    model = YOLO(MODEL_PATH)
    print("YOLO model loaded successfully!")
except Exception as e:
    print(f"Error loading YOLO model: {e}")

def get_yolo_inference(image_bytes, confidence_threshold=0.4):
    """
    Performs inference using the pre-loaded YOLO model.

    Args:
        image_bytes: Raw bytes of the image file.
        confidence_threshold: Minimum confidence for detections.

    Returns:
        A dictionary containing prediction results similar to Roboflow format.
    """
    if model is None:
        print("YOLO model not initialized. Cannot perform inference.")
        return {"error": "YOLO model not initialized on server."}

    try:
        # Convert bytes to numpy array for cv2
        np_arr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if img is None:
            raise ValueError("Failed to decode image from bytes")

        # Get image dimensions
        height, width = img.shape[:2]

        # Perform inference
        results = model(img, conf=confidence_threshold)

        # Convert results to Roboflow-like format
        predictions = []
        for result in results:
            boxes = result.boxes
            if boxes is not None:
                for box in boxes:
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                    conf = box.conf[0].cpu().numpy()
                    cls = int(box.cls[0].cpu().numpy())
                    class_name = model.names[cls]

                    # Calculate center x, y, width, height
                    x = (x1 + x2) / 2
                    y = (y1 + y2) / 2
                    width_box = x2 - x1
                    height_box = y2 - y1

                    predictions.append({
                        'x': float(x),
                        'y': float(y),
                        'width': float(width_box),
                        'height': float(height_box),
                        'confidence': float(conf),
                        'class': class_name,
                        'class_name': class_name
                    })

        return {'predictions': predictions, 'image': {'width': width, 'height': height}}

    except Exception as e:
        print(f"Error during YOLO inference: {e}")
        return {"error": f"YOLO inference failed: {str(e)}"}

def extract_text_from_predictions(image_bytes, predictions, reader=None):
    """
    Extracts text from detected regions using OCR and Gemini analysis.

    Args:
        image_bytes: Raw bytes of the image file.
        predictions: List of prediction dictionaries from YOLO.
        reader: EasyOCR reader instance (optional, will create if None).

    Returns:
        List of dictionaries with prediction data, extracted text, and Gemini analysis.
    """
    if reader is None:
        reader = easyocr.Reader(['en'])

    try:
        # Convert bytes to numpy array for cv2
        np_arr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if img is None:
            raise ValueError("Failed to decode image from bytes")

        extracted_data = []

        for prediction in predictions:
            x, y, width, height = prediction['x'], prediction['y'], prediction['width'], prediction['height']

            # Calculate bounding box coordinates
            x1 = int(x - width / 2)
            y1 = int(y - height / 2)
            x2 = int(x + width / 2)
            y2 = int(y + height / 2)

            # Ensure coordinates are within image bounds
            h, w = img.shape[:2]
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(w, x2), min(h, y2)

            # Crop the region
            cropped = img[y1:y2, x1:x2]

            extracted_text = ""
            gemini_analysis = {}

            if cropped.size == 0:
                extracted_text = ""
            else:
                # Run OCR on cropped image
                ocr_result = reader.readtext(cropped)
                extracted_text = ' '.join([res[1] for res in ocr_result])

                # Analyze with Gemini
                print("Performing OCR on a given bounding box.")
                try:
                    bounding_box = {'x': x, 'y': y, 'width': width, 'height': height}
                    gemini_analysis = analyze_ocr_bounding_box(image_bytes, bounding_box)
                    print("Analyzing the extracted text using the Gemini API.")
                except Exception as e:
                    print(f"Gemini analysis failed: {e}")
                    gemini_analysis = {'error': str(e)}

            # Add extracted text and Gemini analysis to prediction
            prediction_with_text = prediction.copy()
            prediction_with_text['extracted_text'] = extracted_text
            prediction_with_text['gemini_analysis'] = gemini_analysis

            # Extract key information from Gemini analysis for safety and info
            extracted_batch_expiry = gemini_analysis.get("batch number and expiry dates", "No batch number and expiry dates found.")
            extracted_medicine_name = gemini_analysis.get("medicine name", "No medicine name found.")

            # Perform safety analysis and get medicine info
            safety_analysis = analyze_medicine_safety(extracted_batch_expiry)
            medicine_info = get_medicine_info(extracted_medicine_name)

            prediction_with_text['safety_analysis'] = safety_analysis
            prediction_with_text['medicine_info'] = medicine_info

            extracted_data.append(prediction_with_text)

        return extracted_data

    except Exception as e:
        print(f"Error during OCR extraction: {e}")
        return {"error": f"OCR extraction failed: {str(e)}"}
