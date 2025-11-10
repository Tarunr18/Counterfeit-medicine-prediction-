import os
import google.generativeai as genai
from typing import Dict, Optional, List
import json

def initialize_gemini():
    """Initialize Gemini API with the API key."""
    api_key = os.getenv('GOOGLE_API_KEY')
    if not api_key:
        raise ValueError("GOOGLE_API_KEY is not set")
    genai.configure(api_key=api_key)
    return genai.GenerativeModel('gemini-2.5-flash-preview-05-20')


def analyze_medicine_text_with_gemini(extracted_text: str) -> Dict:
    """
    Analyze extracted medicine text using Gemini API to extract structured information.

    Args:
        extracted_text: Raw text extracted from medicine packaging

    Returns:
        Dictionary containing structured medicine information
    """
    try:
        model = initialize_gemini()

        prompt = f"""
        Analyze the following text extracted from medicine packaging and extract key information.
        Return a JSON object with the following fields:
        - brand_name: The brand name of the medicine
        - generic_name: The generic/chemical name if available
        - manufacturer: The manufacturer company name
        - batch_number: Batch/lot number
        - manufacturing_date: Manufacturing date (MM/YYYY format if available)
        - expiry_date: Expiry date (MM/YYYY format if available)
        - dosage: Dosage information
        - strength: Medicine strength/concentration
        - form: Tablet, capsule, syrup, etc.
        - indications: What the medicine is used for (brief)
        - side_effects: Common side effects (brief)
        - confidence_score: Your confidence in the extraction (0-100)

        Text to analyze:
        {extracted_text}

        Return only valid JSON, no additional text.
        """

        response = model.generate_content(prompt)
        result_text = response.text.strip()

        # Clean up the response to ensure it's valid JSON
        if result_text.startswith('```json'):
            result_text = result_text[7:]
        if result_text.endswith('```'):
            result_text = result_text[:-3]
        result_text = result_text.strip()

        # Parse the JSON response
        analysis_result = json.loads(result_text)

        # Validate required fields
        required_fields = ['brand_name', 'manufacturer', 'batch_number', 'expiry_date']
        for field in required_fields:
            if field not in analysis_result:
                analysis_result[field] = None

        return analysis_result

    except Exception as e:
        print(f"Error analyzing text with Gemini: {e}")
        return {
            'brand_name': None,
            'generic_name': None,
            'manufacturer': None,
            'batch_number': None,
            'manufacturing_date': None,
            'expiry_date': None,
            'dosage': None,
            'strength': None,
            'form': None,
            'indications': None,
            'side_effects': None,
            'confidence_score': 0,
            'error': str(e)
        }


def get_medicine_information_with_gemini(expiry_date: str) -> Dict:
    """
    Get information about why a medicine with a specific expiry date is used.

    Args:
        expiry_date: Expiry date of the medicine (MM/YYYY format)

    Returns:
        Dictionary containing information about medicine usage based on expiry date
    """
    try:
        model = initialize_gemini()

        prompt = f"""
        Based on the  "{expiry_date}" of a medicine, provide information about:
        - What this medicine is typically used for
        - Common conditions it treats
        - How long medicines with this expiry date are usually effective
        - Safety considerations regarding expiry dates
        - What happens if medicine is used after expiry

        Return a JSON object with the following fields:
        - primary_uses: What the medicine is used for
        - common_conditions: Conditions it typically treats
        - effectiveness_period: How long it's effective
        - expiry_safety: Safety information about expiry dates
        - post_expiry_risks: Risks of using after expiry

        Return only valid JSON, no additional text.
        """

        response = model.generate_content(prompt)
        result_text = response.text.strip()

        # Clean up the response
        if result_text.startswith('```json'):
            result_text = result_text[7:]
        if result_text.endswith('```'):
            result_text = result_text[:-3]
        result_text = result_text.strip()

        # Parse the JSON response
        info_result = json.loads(result_text)
        return info_result

    except Exception as e:
        print(f"Error getting medicine information with Gemini: {e}")
        return {
            'primary_uses': 'Information not available',
            'common_conditions': 'Information not available',
            'effectiveness_period': 'Information not available',
            'expiry_safety': 'Information not available',
            'post_expiry_risks': 'Information not available',
            'error': str(e)
        }


def analyze_ocr_bounding_box(image_bytes: bytes, bounding_box: Dict) -> Dict:
    """
    Analyze text within a specific bounding box using Gemini Vision API.

    Args:
        image_bytes: Image bytes
        bounding_box: Bounding box coordinates (x, y, width, height)

    Returns:
        Analysis result for the specific region
    """
    try:
        model = initialize_gemini()

        # Convert image bytes to PIL Image for Gemini
        from PIL import Image
        import io
        image = Image.open(io.BytesIO(image_bytes))

        # Crop the image to the bounding box
        x, y, width, height = bounding_box['x'], bounding_box['y'], bounding_box['width'], bounding_box['height']
        x1 = int(x - width / 2)
        y1 = int(y - height / 2)
        x2 = int(x + width / 2)
        y2 = int(y + height / 2)

        # Ensure coordinates are within bounds
        img_width, img_height = image.size
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(img_width, x2), min(img_height, y2)

        cropped_image = image.crop((x1, y1, x2, y2))

        prompt = """
        Extract and analyze text from this medicine packaging image region.
        Focus on identifying:
        - Medicine name/brand
        - Manufacturer
        - Batch number
        - Expiry date
        - Manufacturing date
        - Dosage information
        - Any other relevant medical information

        Return a JSON object with extracted information.
        """

        response = model.generate_content([prompt, cropped_image])
        result_text = response.text.strip()

        # Clean up and parse JSON
        if result_text.startswith('```json'):
            result_text = result_text[7:]
        if result_text.endswith('```'):
            result_text = result_text[:-3]
        result_text = result_text.strip()

        analysis_result = json.loads(result_text)
        return analysis_result

    except Exception as e:
        print(f"Error analyzing bounding box with Gemini: {e}")
        return {'error': str(e)}


def analyze_medicine_safety(batch_expiry_text: str) -> str:
    """
    Analyze medicine batch number and expiry date for potential safety concerns.

    Args:
        batch_expiry_text: Extracted batch number and expiry date text

    Returns:
        Safety analysis string
    """
    try:
        model = initialize_gemini()

        prompt = f"""Analyze the following medicine batch number and expiry date information for potential safety concerns or indicators of counterfeiting.
        Information: "{batch_expiry_text}"

        Consider the validity of the dates and numbers.
        Provide a brief assessment of whether the medicine appears safe to consume based *only* on this batch and expiry information.
        Do not provide medical advice or confirm authenticity; your analysis is based solely on the provided text string format and content plausibility.
        """

        response = model.generate_content(prompt)
        return response.text

    except Exception as e:
        return f"Error analyzing medicine safety: {e}"


def get_medicine_info(medicine_name_text: str) -> str:
    """
    Get brief information about a medicine.

    Args:
        medicine_name_text: Extracted medicine name

    Returns:
        Medicine information string
    """
    if medicine_name_text == "No medicine name found.":
        return "Could not identify a medicine name from the image."

    try:
        model = initialize_gemini()

        prompt = f"""Provide a brief overview of the medicine named "{medicine_name_text}".
        Include its general purpose and typical dosage information if available.
        """

        response = model.generate_content(prompt)
        return response.text

    except Exception as e:
        return f"Error retrieving medicine information: {e}"


def generate_medicine_summary(extracted_text: str) -> str:
    """
    Generate a user-friendly summary and additional information from extracted medicine text.

    Args:
        extracted_text: Raw text extracted from medicine packaging

    Returns:
        Summary string with key information and usage details
    """
    try:
        model = initialize_gemini()

        prompt = f"""
        Based on the following text extracted from medicine packaging, generate a user-friendly summary that includes:
        - Key medicine details (name, manufacturer, dosage, expiry)
        - What the medicine is used for
        - Important usage instructions or warnings
        - Any safety information

        Keep the summary concise but informative, suitable for display to end users.

        Extracted text:
        {extracted_text}

        Return only the summary text, no additional formatting.
        """

        response = model.generate_content(prompt)
        return response.text.strip()

    except Exception as e:
        print(f"Error generating medicine summary with Gemini: {e}")
        return "Unable to generate summary at this time."


def get_medicine_details_by_name(medicine_name: str) -> Dict:
    """
    Get detailed medicine information using Gemini API based on medicine name.

    Args:
        medicine_name: Name of the medicine

    Returns:
        Dictionary containing detailed medicine information
    """
    try:
        model = initialize_gemini()

        prompt = f"""
        Provide detailed information about the medicine named "{medicine_name}".
        Return a JSON object with the following fields:
        - name: The medicine name
        - description: Brief description of what the medicine is
        - uses: Primary uses and indications
        - dosage: Typical dosage information
        - side_effects: Common side effects
        - precautions: Important precautions or warnings
        - interactions: Known drug interactions (if any)
        - storage: How to store the medicine
        - manufacturer: Common manufacturers (if known)
        - category: Medicine category (e.g., antibiotic, painkiller, etc.)

        If you don't have specific information about this medicine, provide general information based on the name or return appropriate defaults.
        Return only valid JSON, no additional text.
        """

        response = model.generate_content(prompt)
        result_text = response.text.strip()

        # Clean up the response to ensure it's valid JSON
        if result_text.startswith('```json'):
            result_text = result_text[7:]
        if result_text.endswith('```'):
            result_text = result_text[:-3]
        result_text = result_text.strip()

        # Parse the JSON response
        medicine_details = json.loads(result_text)
        return medicine_details

    except Exception as e:
        print(f"Error getting medicine details with Gemini: {e}")
        return {
            'name': medicine_name,
            'description': 'Information not available',
            'uses': 'Information not available',
            'dosage': 'Information not available',
            'side_effects': 'Information not available',
            'precautions': 'Information not available',
            'interactions': 'Information not available',
            'storage': 'Information not available',
            'manufacturer': 'Information not available',
            'category': 'Information not available',
            'error': str(e)
        }
