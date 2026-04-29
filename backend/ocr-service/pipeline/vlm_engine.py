"""
VLM Engine module — uses Qwen2.5-VL via the Hugging Face Inference API
to extract structured data from engineering drawing images in a single
inference pass.

Instead of downloading ~15 GB of model weights locally, this module
sends the image to HuggingFace's hosted endpoint and receives the
response over HTTP.
"""

import base64
import json
import mimetypes
import re

from huggingface_hub import InferenceClient

import config

# ------------------------------------------------------------------ #
#  Singleton client                                                     #
# ------------------------------------------------------------------ #

_client = None


def _get_client() -> InferenceClient:
    """
    Return a reusable InferenceClient.
    The HF token is read from config (env var HF_API_TOKEN).
    """
    global _client

    if _client is None:
        if not config.HF_API_TOKEN:
            raise RuntimeError(
                "HF_API_TOKEN is not set. Get a free token at "
                "https://huggingface.co/settings/tokens and add it "
                "to your .env or environment."
            )

        client_kwargs = {
            "provider": config.HF_PROVIDER or "auto",
            "api_key": config.HF_API_TOKEN,
        }

        _client = InferenceClient(**client_kwargs)
        print(f"  [VLM] Using HF Inference API → {config.VLM_MODEL_NAME}")
        print(f"  [VLM] Provider: {config.HF_PROVIDER or 'auto'}")

    return _client


# ------------------------------------------------------------------ #
#  Image encoding helper                                               #
# ------------------------------------------------------------------ #

def _image_to_data_url(image_path: str) -> str:
    """
    Read a local image file and return a base64 data-URL string
    suitable for the HF chat-completions vision API.
    """
    mime_type, _ = mimetypes.guess_type(image_path)
    if mime_type is None:
        mime_type = "image/png"

    with open(image_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")

    return f"data:{mime_type};base64,{b64}"


# ------------------------------------------------------------------ #
#  Extraction prompt                                                   #
# ------------------------------------------------------------------ #

EXTRACTION_PROMPT = """You are an expert engineering drawing analyzer. Examine this transformer/electrical equipment engineering drawing image carefully and extract ALL information you can read.

Return your response as a JSON object with exactly this structure:

{
  "meta": {
    "title": "drawing title from the title block",
    "company": "company/manufacturer name",
    "drawing_number": "drawing number / DRG NO",
    "revision": "revision number",
    "units": "mm or inch (whichever is used in the drawing)"
  },
  "transformer": {
    "type": "equipment type (e.g. outdoor oil cooled CT)",
    "rating_kva": "power rating in kVA or VA",
    "voltage_primary": "primary/HV voltage with unit",
    "voltage_secondary": "secondary/LV voltage with unit",
    "phase": "number of phases",
    "frequency": "frequency in Hz"
  },
  "dimensions": {
    "overall_height": "overall height value with unit",
    "overall_width": "overall width value with unit",
    "overall_depth": "overall depth value with unit",
    "tank": {
      "height": "tank height",
      "width": "tank width",
      "depth": "tank depth"
    }
  },
  "components": [
    {
      "name": "component name",
      "quantity": "quantity",
      "material": "material if specified",
      "notes": "any additional notes"
    }
  ],
  "views": {
    "top_view": true or false,
    "front_view": true or false,
    "side_view": true or false
  },
  "annotations": [
    {
      "label": "dimension label or description",
      "value": "numeric value",
      "unit": "measurement unit"
    }
  ],
  "raw_text": "ALL readable text from the drawing, concatenated with newlines"
}

Rules:
- Read ALL text visible in the drawing, including tiny labels and numbers
- Pay special attention to the title block (usually bottom-right corner)
- Extract ALL items from the bill of materials / details table
- Extract ALL dimension values with their units
- For views, check if labels like "TOP VIEW", "FRONT VIEW", "SIDE VIEW" exist
- For missing/unreadable information, use empty strings ""
- Return ONLY valid JSON, no explanation or commentary"""


# ------------------------------------------------------------------ #
#  Public API                                                          #
# ------------------------------------------------------------------ #

def extract_drawing_data(image_path: str) -> dict:
    """
    Process an engineering drawing image through Qwen2.5-VL via the
    HuggingFace Inference API and extract structured data.

    Args:
        image_path: Absolute path to the drawing image file.

    Returns:
        A dict with keys: meta, transformer, dimensions, components,
        views, annotations, raw_text.
    """
    client = _get_client()

    # Encode image as base64 data-URL
    image_data_url = _image_to_data_url(image_path)

    # Build the chat message with the image
    messages = [
        {
            "role": "user",
            "content": [
                {
                    "type": "image_url",
                    "image_url": {"url": image_data_url},
                },
                {
                    "type": "text",
                    "text": EXTRACTION_PROMPT,
                },
            ],
        }
    ]

    # Call the HF Inference API
    print("  [VLM] Sending image to HF Inference API...")
    response = client.chat.completions.create(
        model=config.VLM_MODEL_NAME,
        messages=messages,
        max_tokens=config.VLM_MAX_TOKENS,
    )

    response_text = response.choices[0].message.content
    print(f"  [VLM] ✓ Response received ({len(response_text)} chars)")

    return _parse_response(response_text)


# ------------------------------------------------------------------ #
#  Response parsing                                                    #
# ------------------------------------------------------------------ #

_EMPTY_RESULT = {
    "meta": {
        "title": "", "company": "", "drawing_number": "",
        "revision": "", "units": "mm",
    },
    "transformer": {
        "type": "", "rating_kva": "", "voltage_primary": "",
        "voltage_secondary": "", "phase": "", "frequency": "",
    },
    "dimensions": {
        "overall_height": "", "overall_width": "", "overall_depth": "",
        "tank": {"height": "", "width": "", "depth": ""},
    },
    "components": [],
    "views": {"top_view": False, "front_view": False, "side_view": False},
    "annotations": [],
    "raw_text": "",
}


def _parse_response(response_text: str) -> dict:
    """
    Parse the VLM response text into a structured dict.
    Handles markdown code fences and malformed JSON gracefully.
    """
    text = response_text.strip()

    # Strip markdown code block wrappers (```json ... ```)
    if text.startswith("```"):
        text = re.sub(r'^```(?:json)?\s*\n?', '', text)
        text = re.sub(r'\n?```\s*$', '', text)

    # Attempt 1: parse the full text as JSON
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Attempt 2: find the outermost JSON object in the text
    json_match = re.search(r'\{[\s\S]*\}', text)
    if json_match:
        try:
            return json.loads(json_match.group())
        except json.JSONDecodeError:
            pass

    # All parsing failed — return the raw text in the empty structure
    print("  [VLM] ⚠ Could not parse JSON response, returning raw text")
    fallback = dict(_EMPTY_RESULT)
    fallback["raw_text"] = response_text
    return fallback
