import os
import requests
from typing import Dict, Optional

def search_medicine_info(medicine_name: str) -> Optional[Dict]:
    """
    Search for medicine information using Google Custom Search API.

    Args:
        medicine_name: The name of the medicine to search for.

    Returns:
        Dictionary containing medicine information or None if failed.
    """
    api_key = os.getenv('GOOGLE_API_KEY')
    search_engine_id = os.getenv('GOOGLE_SEARCH_ENGINE_ID')

    if not api_key or not search_engine_id:
        print("Google API key or Search Engine ID not configured")
        return None

    try:
        # Construct the search query
        query = f"{medicine_name} medicine uses side effects dosage"
        url = "https://www.googleapis.com/customsearch/v1"
        params = {
            'key': api_key,
            'cx': search_engine_id,
            'q': query,
            'num': 3,  # Get top 3 results
            'safe': 'active'
        }

        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()

        data = response.json()
        items = data.get('items', [])

        if not items:
            return None

        # Extract relevant information from the first result
        first_result = items[0]
        snippet = first_result.get('snippet', '')
        title = first_result.get('title', '')

        # Basic parsing of medicine information
        medicine_info = {
            'name': medicine_name,
            'title': title,
            'description': snippet,
            'source': first_result.get('link', ''),
            'uses': extract_uses_from_text(snippet),
            'side_effects': extract_side_effects_from_text(snippet)
        }

        return medicine_info

    except Exception as e:
        print(f"Error searching medicine info: {e}")
        return None

def extract_uses_from_text(text: str) -> str:
    """Extract uses information from search result text."""
    text_lower = text.lower()
    if 'used to' in text_lower or 'used for' in text_lower:
        # Simple extraction - in a real implementation, you'd use more sophisticated NLP
        return text[:200] + "..." if len(text) > 200 else text
    return "Information not available in search results"

def extract_side_effects_from_text(text: str) -> str:
    """Extract side effects information from search result text."""
    text_lower = text.lower()
    if 'side effect' in text_lower or 'adverse' in text_lower:
        return text[:200] + "..." if len(text) > 200 else text
    return "Information not available in search results"
