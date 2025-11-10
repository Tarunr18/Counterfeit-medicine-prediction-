import os
from typing import Dict, Any

import pandas as pd
from django.conf import settings


_CSV_DF = None
_CSV_COLUMNS = []


def _load_csv() -> None:
    global _CSV_DF, _CSV_COLUMNS
    if _CSV_DF is not None:
        return

    # settings.BASE_DIR points to backendfile/
    base_dir = getattr(settings, "BASE_DIR", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    csv_path = os.path.normpath(os.path.join(base_dir, "..", "converted_csv.csv"))

    if not os.path.exists(csv_path):
        # Try alternative path (project root if run differently)
        alt_path = os.path.normpath(os.path.join(base_dir, "converted_csv.csv"))
        if os.path.exists(alt_path):
            csv_path = alt_path

    try:
        _CSV_DF = pd.read_csv(csv_path)
        # Normalize column names (strip spaces/newlines)
        _CSV_DF.columns = [str(c).strip() for c in _CSV_DF.columns]
        _CSV_COLUMNS = list(_CSV_DF.columns)
    except Exception as e:
        # If CSV cannot be loaded, keep dataframe None; callers must handle
        _CSV_DF = None
        _CSV_COLUMNS = []
        print(f"[ocr_match] Failed to load CSV at {csv_path}: {e}")


def _normalize_name(name: str) -> str:
    return (name or "").strip().lower()


def match_medicine_name_by_name(name: str) -> Dict[str, Any]:
    """
    Exact-match verification on 'Brand Name' column in converted_csv.csv.
    Returns a dict used by views.predict_medicine.
    """
    _load_csv()

    normalized = _normalize_name(name)
    if not normalized:
        return {
            "verified": False,
            "reason": "Empty medicine name",
            "matched_row": None,
            "columns": _CSV_COLUMNS,
        }

    if _CSV_DF is None or _CSV_DF.empty:
        return {
            "verified": False,
            "reason": "Dataset unavailable",
            "matched_row": None,
            "columns": _CSV_COLUMNS,
        }

    # Choose the column that holds medicine names. From the provided CSV, it's 'Brand Name'.
    name_col_candidates = [
        "Brand Name",
        "brand name",
        "Brand",
        "Medicine Name",
        "Name",
    ]
    col = next((c for c in name_col_candidates if c in _CSV_DF.columns), None)
    if col is None:
        # Fallback: use first column
        col = _CSV_DF.columns[0]

    # Build a lowercase view for comparison
    lower_series = _CSV_DF[col].astype(str).str.strip().str.lower()
    mask = lower_series == normalized

    if not mask.any():
        return {
            "verified": False,
            "reason": "No exact match",
            "matched_row": None,
            "columns": _CSV_COLUMNS,
        }

    # If multiple rows, take the first
    row = _CSV_DF[mask].iloc[0].to_dict()
    return {
        "verified": True,
        "reason": "Exact match found",
        "matched_row": row,
        "columns": _CSV_COLUMNS,
    }


def process_image_bytes(image_bytes: bytes) -> Dict[str, Any]:
    """
    Minimal stub that returns no OCR extraction but keeps current flow intact.
    If you later add OCR, populate 'extracted' with keys like 'Brand Name' and
    add 'matches' with matched rows.
    """
    return {
        "extracted": {},
        "matches": [],
        "num_matches": 0,
        "match_strategy": "none",
        "verified": False,
        "verification_details": {},
    }
