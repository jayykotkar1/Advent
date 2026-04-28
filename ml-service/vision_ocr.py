"""
Shared Google Cloud Vision OCR helper for ml-service.

Provides a drop-in replacement for pytesseract calls.
All ml-service modules can import from here instead of using pytesseract directly.

Set GOOGLE_APPLICATION_CREDENTIALS env var to enable Vision API.
Falls back to pytesseract when Vision is not available.
"""

import os
import io

import cv2
import numpy as np

# ── Google Vision setup ──────────────────────────────────────────────
_vision_client = None
_vision_available = False

try:
    from google.cloud import vision as _gvision

    if os.environ.get("GOOGLE_APPLICATION_CREDENTIALS") or os.environ.get("GOOGLE_CLOUD_PROJECT"):
        _vision_client = _gvision.ImageAnnotatorClient()
        _vision_available = True
        print("✅ [ml-service] Google Cloud Vision OCR initialised")
except ImportError:
    pass
except Exception as _exc:
    print(f"⚠️  [ml-service] Google Vision init failed ({_exc})")

# ── Tesseract fallback ───────────────────────────────────────────────
try:
    import pytesseract as _pytesseract
except ImportError:
    _pytesseract = None


def _numpy_to_png_bytes(image: np.ndarray) -> bytes:
    """Encode a numpy image (BGR or grayscale) to PNG bytes for the Vision API."""
    success, encoded = cv2.imencode('.png', image)
    if not success:
        raise ValueError("Failed to encode image to PNG")
    return encoded.tobytes()


def image_to_string(image, config: str = "") -> str:
    """Drop-in replacement for pytesseract.image_to_string.

    Accepts a numpy array (BGR/gray) or a PIL Image.
    Uses Google Vision when available, falls back to pytesseract.
    """
    # Convert PIL Image to numpy if needed
    if hasattr(image, 'convert'):
        image = np.array(image.convert('RGB'))
        image = cv2.cvtColor(image, cv2.COLOR_RGB2BGR)

    if not isinstance(image, np.ndarray):
        # If it's somehow a string (file path), read it
        if isinstance(image, str):
            image = cv2.imread(image)
            if image is None:
                return ""

    # 1) Google Cloud Vision
    if _vision_available and _vision_client is not None:
        try:
            content = _numpy_to_png_bytes(image)
            gv_image = _gvision.Image(content=content)
            response = _vision_client.document_text_detection(image=gv_image)

            if response.error and response.error.message:
                raise RuntimeError(response.error.message)

            if response.full_text_annotation and response.full_text_annotation.text:
                return response.full_text_annotation.text.strip()
            return ""
        except Exception:
            pass  # Fall through to Tesseract

    # 2) Tesseract fallback
    if _pytesseract is not None:
        return _pytesseract.image_to_string(image, config=config) or ""

    return ""


def image_to_osd(image) -> str:
    """Orientation and script detection — Tesseract only (Vision doesn't have this).

    Returns the OSD string or a default 'Rotate: 0' if unavailable.
    """
    if _pytesseract is not None:
        return _pytesseract.image_to_osd(image)
    return "Rotate: 0\nOrientation in degrees: 0\nScript: Latin\n"


def image_to_data(image, output_type=None, config: str = ""):
    """Drop-in replacement for pytesseract.image_to_data.

    For structured data output, uses Tesseract as Vision API doesn't
    return the same format directly.
    """
    if _pytesseract is not None:
        if output_type is None:
            output_type = _pytesseract.Output.DICT
        return _pytesseract.image_to_data(image, output_type=output_type, config=config)

    # Minimal fallback returning empty dict structure
    return {
        "text": [],
        "conf": [],
        "left": [],
        "top": [],
        "width": [],
        "height": [],
    }


def is_available() -> bool:
    """Check if any OCR engine is available."""
    return _vision_available or _pytesseract is not None


def get_engine_name() -> str:
    """Return the name of the active OCR engine."""
    if _vision_available:
        return "google_vision"
    if _pytesseract is not None:
        return "tesseract"
    return "none"


# Re-export pytesseract's Output class for compatibility
class Output:
    DICT = "dict"

if _pytesseract is not None:
    Output = _pytesseract.Output
