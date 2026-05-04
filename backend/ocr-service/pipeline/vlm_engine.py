"""
VLM Engine — Extracts 3D-modelable geometry from engineering drawings
via the HuggingFace Inference API.

Sends the drawing image as base64 to a hosted Qwen VL model and
receives structured JSON containing every component's shape,
dimensions, and spatial position — everything needed to generate
a 3D CAD model of the equipment.
"""

import base64
import json
import mimetypes
import re
import time

from huggingface_hub import InferenceClient

import config

# ------------------------------------------------------------------ #
#  Singleton client                                                    #
# ------------------------------------------------------------------ #

_client = None


def _get_client() -> InferenceClient:
    """Return a reusable InferenceClient."""
    global _client

    if _client is None:
        if not config.HF_API_TOKEN:
            raise RuntimeError(
                "HF_API_TOKEN is not set. Get a free token at "
                "https://huggingface.co/settings/tokens and add it "
                "to your .env file."
            )

        _client = InferenceClient(
            provider=config.HF_PROVIDER or "auto",
            api_key=config.HF_API_TOKEN,
        )
        print(f"  [VLM] HF Inference API → {config.VLM_MODEL_NAME}")
        print(f"  [VLM] Provider: {config.HF_PROVIDER or 'auto'}")

    return _client


# ------------------------------------------------------------------ #
#  Image encoding                                                      #
# ------------------------------------------------------------------ #

def _image_to_data_url(image_path: str) -> str:
    """Convert a local image file to a base64 data-URL."""
    mime_type, _ = mimetypes.guess_type(image_path)
    if mime_type is None:
        mime_type = "image/png"

    with open(image_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")

    return f"data:{mime_type};base64,{b64}"


# ------------------------------------------------------------------ #
#  3D-Extraction Prompt                                                #
# ------------------------------------------------------------------ #

EXTRACTION_PROMPT = """You are an expert engineering drawing analyst. Your goal is to extract ALL data needed to build an accurate 3D CAD model from this 2D engineering drawing.

The drawing may depict a Current Transformer (CT), Potential Transformer (PT), or similar electrical equipment. It typically contains multiple orthographic views (Front, Side, Top) and a bill-of-materials table.

ANALYZE the drawing and return a single JSON object with this structure:

{
  "drawing_info": {
    "title": "exact title from the title block",
    "company": "manufacturer name",
    "drawing_number": "DRG NO value",
    "equipment_type": "e.g. 33 KV Outdoor Oil Cooled CT",
    "voltage_rating": "e.g. 33 KV",
    "ratio": "e.g. 800-400-200/1-1-1A",
    "accuracy_class": "e.g. 0.2S/5P20/PS",
    "burden": "e.g. 30/30VA",
    "client_info": "client name or RC NO if present",
    "units": "mm",
    "tolerance": "e.g. +/- 5%",
    "general_notes": ["note 1", "note 2"]
  },

  "views_present": ["front", "side", "top"],

  "overall_envelope": {
    "total_height": 0,
    "total_width": 0,
    "total_depth": 0
  },

  "components": [
    {
      "sr_no": 1,
      "name": "descriptive component name",
      "quantity": 1,
      "material": "material if stated",
      "shape": "cylinder | box | frustum | disc | channel | tube | ring | dome | plate | custom",
      "dimensions": {
        "height": 0,
        "width": 0,
        "depth": 0,
        "outer_diameter": 0,
        "inner_diameter": 0,
        "thickness": 0,
        "top_diameter": 0,
        "bottom_diameter": 0,
        "length": 0
      },
      "position": {
        "description": "e.g. centered on top of tank, offset 145mm from center",
        "from_base_y": 0,
        "from_center_x": 0,
        "from_center_z": 0
      },
      "notes": "brief note, max 50 chars"
    }
  ],

  "winding_details": [
    {
      "type": "primary or secondary",
      "wire_spec": "wire size and cross-section",
      "turns": "number of turns",
      "material": "winding material"
    }
  ],

  "dimension_map": [
    {
      "view": "front | side | top",
      "value": 0,
      "unit": "mm",
      "description": "what the dimension measures, e.g. tank width, bushing height"
    }
  ]
}

CRITICAL RULES:
1. Extract EVERY numeric dimension visible in the drawing — attach each to a component or to the dimension_map.
2. For each component, determine the closest 3D shape primitive (cylinder for round parts, box for rectangular, frustum for tapered, etc.).
3. Read dimensions from ALL views (front, side, top) to get width, height, AND depth.
4. Read the entire DETAILS / bill-of-materials table row by row.
5. Read winding tables if present.
6. Use only values you can actually read. Use 0 for dimensions you cannot determine.
7. Keep notes SHORT (max 50 characters). Do NOT repeat text.
8. Return ONLY valid JSON. No explanation, no commentary, no markdown fences."""


# ------------------------------------------------------------------ #
#  Public API                                                          #
# ------------------------------------------------------------------ #

def extract_drawing_data(image_path: str) -> dict:
    """
    Send an engineering drawing to the VLM and get back structured
    3D-modelable geometry data.

    Args:
        image_path: Absolute path to the drawing image.

    Returns:
        Parsed dict ready for 3D model generation.
    """
    client = _get_client()
    image_data_url = _image_to_data_url(image_path)

    messages = [
        {
            "role": "user",
            "content": [
                {"type": "image_url", "image_url": {"url": image_data_url}},
                {"type": "text", "text": EXTRACTION_PROMPT},
            ],
        }
    ]

    print("  [VLM] Sending image to HF Inference API...")

    max_retries = 3
    retry_delays = [5, 15, 30]  # seconds
    last_error = None

    for attempt in range(max_retries + 1):
        try:
            response = client.chat.completions.create(
                model=config.VLM_MODEL_NAME,
                messages=messages,
                max_tokens=config.VLM_MAX_TOKENS,
                temperature=0.1,
                top_p=0.9,
            )

            response_text = response.choices[0].message.content
            print(f"  [VLM] ✓ Response received ({len(response_text)} chars)")
            return _parse_response(response_text)

        except Exception as e:
            last_error = e
            error_str = str(e)
            is_retryable = any(code in error_str for code in ["504", "503", "429", "502", "timeout", "Timeout"])

            if is_retryable and attempt < max_retries:
                delay = retry_delays[attempt]
                print(f"  [VLM] ⚠ Attempt {attempt + 1} failed ({error_str[:80]})")
                print(f"  [VLM]   Retrying in {delay}s...")
                time.sleep(delay)
            else:
                break

    raise RuntimeError(f"VLM extraction failed after {max_retries + 1} attempts: {last_error}")


# ------------------------------------------------------------------ #
#  Response parsing                                                    #
# ------------------------------------------------------------------ #

def _strip_repetitions(text: str) -> str:
    """
    Detect and truncate repetitive patterns that VLMs sometimes
    produce (e.g. the same phrase repeated 100+ times).
    """
    # Find any substring of 20-100 chars that repeats 5+ times consecutively
    pattern = re.compile(r'(.{20,100}?)\1{4,}', re.DOTALL)
    cleaned = pattern.sub(r'\1', text)
    if len(cleaned) < len(text):
        print(f"  [VLM] ⚠ Stripped {len(text) - len(cleaned)} repeated chars")
    return cleaned


def _extract_json_object(text: str) -> str | None:
    """
    Find the outermost balanced JSON object in the text.
    Handles nested braces correctly instead of using greedy regex.
    """
    start = text.find('{')
    if start == -1:
        return None

    depth = 0
    in_string = False
    escape = False

    for i in range(start, len(text)):
        ch = text[i]

        if escape:
            escape = False
            continue

        if ch == '\\' and in_string:
            escape = True
            continue

        if ch == '"' and not escape:
            in_string = not in_string
            continue

        if in_string:
            continue

        if ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0:
                return text[start:i + 1]

    # Unbalanced — return up to last } and try to close it
    last_brace = text.rfind('}')
    if last_brace > start:
        return text[start:last_brace + 1]

    return None


def _parse_response(response_text: str) -> dict:
    """
    Parse the VLM response into a structured dict.
    Handles code fences, repetition, and truncated JSON.
    """
    text = response_text.strip()

    # Strip markdown code fences
    text = re.sub(r'^```(?:json)?\s*\n?', '', text)
    text = re.sub(r'\n?```\s*$', '', text)

    # Remove repetitions
    text = _strip_repetitions(text)

    # Attempt 1: direct parse
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Attempt 2: extract balanced JSON object
    json_str = _extract_json_object(text)
    if json_str:
        try:
            return json.loads(json_str)
        except json.JSONDecodeError:
            # Attempt 3: try to fix truncated JSON (missing closing braces/brackets)
            fixed = _try_fix_truncated_json(json_str)
            if fixed:
                try:
                    return json.loads(fixed)
                except json.JSONDecodeError:
                    pass

    # All parsing failed
    print("  [VLM] ⚠ Could not parse JSON — returning raw text in fallback")
    return _fallback_result(response_text)


def _try_fix_truncated_json(text: str) -> str | None:
    """
    Attempt to fix JSON that was truncated mid-generation by
    closing any open brackets/braces and trimming trailing commas.
    """
    # Remove any trailing incomplete key-value pair
    text = re.sub(r',\s*"[^"]*"?\s*$', '', text)
    # Remove trailing commas before we add closing brackets
    text = re.sub(r',\s*$', '', text)

    # Count unclosed brackets
    open_braces = text.count('{') - text.count('}')
    open_brackets = text.count('[') - text.count(']')

    if open_braces < 0 or open_brackets < 0:
        return None

    # Close them
    text += ']' * open_brackets
    text += '}' * open_braces

    return text


def _fallback_result(raw_text: str) -> dict:
    """Return the minimum valid structure with raw text preserved."""
    return {
        "drawing_info": {
            "title": "", "company": "", "drawing_number": "",
            "equipment_type": "", "voltage_rating": "",
            "ratio": "", "accuracy_class": "", "burden": "",
            "client_info": "", "units": "mm", "tolerance": "",
            "general_notes": [],
        },
        "views_present": [],
        "overall_envelope": {"total_height": 0, "total_width": 0, "total_depth": 0},
        "components": [],
        "winding_details": [],
        "dimension_map": [],
        "_raw_text": raw_text,
        "_parse_error": True,
    }
