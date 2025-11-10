import os
from django.conf import settings
from roboflow import Roboflow
import numpy as np
import cv2
import easyocr

# --- Initialize Roboflow Model Globally (or as a singleton) ---
# This ensures the model is loaded once when the app starts, not on every request.
# Access environment variables from settings
ROBOFLOW_API_KEY = settings.ROBOFLOW_API_KEY
ROBOFLOW_WORKSPACE = settings.ROBOFLOW_WORKSPACE
ROBOFLOW_PROJECT_ID = settings.ROBOFLOW_PROJECT_ID
ROBOFLOW_VERSION = int(settings.ROBOFLOW_VERSION) # Ensure version is an integer

rf = None
project = None
model = None

try:
    rf = Roboflow(api_key=ROBOFLOW_API_KEY)
    project = rf.workspace(ROBOFLOW_WORKSPACE).project(ROBOFLOW_PROJECT_ID)
    model = project.version(ROBOFLOW_VERSION).model
    print("Roboflow model loaded successfully!") # For debugging
except Exception as e:
    print(f"Error loading Roboflow model: {e}")
    # Consider raising an exception or logging this more robustly
    # so you know if the model failed to load at startup.


def get_roboflow_inference(image_bytes, confidence_threshold=40, overlap_threshold=30):
    """
    Performs inference using the pre-loaded Roboflow model.

    Args:
        image_bytes: Raw bytes of the image file.
        confidence_threshold: Minimum confidence for detections.
        overlap_threshold: IOU threshold for NMS.

    Returns:
        A dictionary containing prediction results from Roboflow.
        Or None if the model failed to load.
    """
    if model is None:
        print("Roboflow model not initialized. Cannot perform inference.")
        return {"error": "Roboflow model not initialized on server."}

    try:
        # Convert bytes to numpy array for cv2
        np_arr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if img is None:
            raise ValueError("Failed to decode image from bytes")

        # Now call predict with the numpy array
        results = model.predict(
            img,
            confidence=confidence_threshold,
            overlap=overlap_threshold
        ).json()
        return results
    except Exception as e:
        print(f"Error during Roboflow inference: {e}")
        return {"error": f"Roboflow inference failed: {str(e)}"}


def extract_text_from_predictions(image_bytes, predictions, reader=None):
    """
    Extracts text from detected regions using OCR.

    Args:
        image_bytes: Raw bytes of the image file.
        predictions: List of prediction dictionaries from Roboflow.
        reader: EasyOCR reader instance (optional, will create if None).

    Returns:
        List of dictionaries with prediction data and extracted text.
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

            if cropped.size == 0:
                extracted_text = ""
            else:
                # Run OCR on cropped image
                ocr_result = reader.readtext(cropped)
                # Extract text
                extracted_text = ' '.join([res[1] for res in ocr_result])

            # Add extracted text to prediction
            prediction_with_text = prediction.copy()
            prediction_with_text['extracted_text'] = extracted_text
            extracted_data.append(prediction_with_text)

        return extracted_data

    except Exception as e:
        print(f"Error during OCR extraction: {e}")
        return {"error": f"OCR extraction failed: {str(e)}"}
