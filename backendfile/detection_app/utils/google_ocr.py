import base64
import os
from typing import List, Tuple
import requests


def ocr_text_and_lines_from_bytes_google(image_bytes: bytes, api_key: str | None = None) -> tuple[str, List[Tuple[str, List[Tuple[int, int]]]]]:
    """
    Calls Google Cloud Vision OCR (REST) with an API key and returns:
      - concatenated lowercased text
      - list of (text, [ (x,y), (x,y), (x,y), (x,y) ]) per word

    This uses the annotate endpoint with DOCUMENT_TEXT_DETECTION for better text structure.
    """
    key = api_key or os.getenv("GOOGLE_API_KEY")
    if not key:
        raise ValueError("GOOGLE_API_KEY is not set")

    url = f"https://vision.googleapis.com/v1/images:annotate?key={key}"
    img_b64 = base64.b64encode(image_bytes).decode("utf-8")
    payload = {
        "requests": [
            {
                "image": {"content": img_b64},
                "features": [{"type": "DOCUMENT_TEXT_DETECTION"}]
            }
        ]
    }
    resp = requests.post(url, json=payload, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    responses = data.get("responses", [])
    if not responses:
        return "", []

    res = responses[0]
    full_text_ann = res.get("fullTextAnnotation", {})
    text = (full_text_ann.get("text") or "").lower()

    out_lines: List[Tuple[str, List[Tuple[int, int]]]] = []
    # Walk words to provide text with bounding box similar to EasyOCR output
    for page in full_text_ann.get("pages", []) or []:
        for block in page.get("blocks", []) or []:
            for para in block.get("paragraphs", []) or []:
                for word in para.get("words", []) or []:
                    symbols = word.get("symbols", []) or []
                    wtext = "".join(s.get("text", "") for s in symbols)
                    if not wtext:
                        continue
                    bb = word.get("boundingBox", {}).get("vertices", [])
                    # Normalize to 4 points (x,y)
                    pts: List[Tuple[int, int]] = []
                    for v in bb:
                        pts.append((int(v.get("x", 0)), int(v.get("y", 0))))
                    # pad or truncate to 4 points
                    if len(pts) < 4:
                        pts += [(0, 0)] * (4 - len(pts))
                    elif len(pts) > 4:
                        pts = pts[:4]
                    out_lines.append((wtext, pts))

    return text.replace("\n", " "), out_lines


