"""
OCR engine for the doc-service.

Primary:   Google Cloud Vision API  (DOCUMENT_TEXT_DETECTION)
Fallback:  PaddleOCR → Tesseract (pytesseract)

Set GOOGLE_APPLICATION_CREDENTIALS env var to the path of a GCP service-account
JSON key file to enable Google Vision.  When credentials are absent the engine
falls back to PaddleOCR / Tesseract automatically.
"""

import os
import re
from typing import List, Tuple

# ──────────────────────────────────────────────────────────────────────
# Google Cloud Vision (primary)
# ──────────────────────────────────────────────────────────────────────
_vision_client = None
_vision_available = False

try:
    from google.cloud import vision

    # Only instantiate if credentials are configured
    if os.environ.get("GOOGLE_APPLICATION_CREDENTIALS") or os.environ.get("GOOGLE_CLOUD_PROJECT"):
        _vision_client = vision.ImageAnnotatorClient()
        _vision_available = True
        print("✅ Google Cloud Vision OCR initialised")
    else:
        print("ℹ️  GOOGLE_APPLICATION_CREDENTIALS not set – Vision API disabled, using fallback OCR")
except ImportError:
    print("ℹ️  google-cloud-vision not installed – using fallback OCR")
except Exception as exc:
    print(f"⚠️  Google Vision init failed ({exc}) – using fallback OCR")

# ──────────────────────────────────────────────────────────────────────
# PaddleOCR fallback
# ──────────────────────────────────────────────────────────────────────
try:
    from paddleocr import PaddleOCR
except Exception:
    PaddleOCR = None

_paddle_ocr = None
if PaddleOCR is not None:
    try:
        _paddle_ocr = PaddleOCR(use_angle_cls=True, lang='en')
    except Exception:
        _paddle_ocr = None

# ──────────────────────────────────────────────────────────────────────
# Tesseract fallback
# ──────────────────────────────────────────────────────────────────────
try:
    import pytesseract
except Exception:
    pytesseract = None

try:
    from PIL import Image
except Exception:
    Image = None


# ──────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────

def _clean_line(text: str) -> str:
    text = (text or '').strip()
    if not text or not re.search(r'[A-Za-z0-9]', text):
        return ''
    return text


# ──────────────────────────────────────────────────────────────────────
# Google Vision OCR implementation
# ──────────────────────────────────────────────────────────────────────

def _run_vision_ocr(image_path: str) -> str:
    """Use Google Cloud Vision DOCUMENT_TEXT_DETECTION for high-quality OCR.

    This mode is optimised for dense text in scanned documents and engineering
    drawings, producing structured paragraphs with reading-order preserved.
    """
    with open(image_path, 'rb') as f:
        content = f.read()

    image = vision.Image(content=content)

    # DOCUMENT_TEXT_DETECTION gives paragraph-level structure with reading
    # order, which is better for engineering spec sheets than TEXT_DETECTION.
    response = _vision_client.document_text_detection(image=image)

    if response.error and response.error.message:
        raise RuntimeError(f"Vision API error: {response.error.message}")

    full_text = response.full_text_annotation
    if not full_text or not full_text.text:
        return ''

    return full_text.text.strip()


def _run_vision_ocr_with_bounds(image_path: str) -> List[Tuple[str, list]]:
    """Return (text, bounding_box_vertices) pairs for each detected block.

    Useful for downstream table extraction and spatial analysis.
    """
    with open(image_path, 'rb') as f:
        content = f.read()

    image = vision.Image(content=content)
    response = _vision_client.document_text_detection(image=image)

    if response.error and response.error.message:
        raise RuntimeError(f"Vision API error: {response.error.message}")

    results = []
    full_text = response.full_text_annotation
    if not full_text:
        return results

    for page in full_text.pages:
        for block in page.blocks:
            block_text_parts = []
            for paragraph in block.paragraphs:
                para_words = []
                for word in paragraph.words:
                    word_text = ''.join(symbol.text for symbol in word.symbols)
                    para_words.append(word_text)
                block_text_parts.append(' '.join(para_words))
            text = '\n'.join(block_text_parts)
            vertices = []
            if block.bounding_box and block.bounding_box.vertices:
                vertices = [(v.x, v.y) for v in block.bounding_box.vertices]
            results.append((text, vertices))

    return results


# ──────────────────────────────────────────────────────────────────────
# PaddleOCR fallback implementation
# ──────────────────────────────────────────────────────────────────────

def _run_paddle_ocr(image_path: str) -> str:
    """Run PaddleOCR with spatial sorting (top-to-bottom, left-to-right)."""
    result = _paddle_ocr.ocr(image_path, cls=True)
    items = []
    for page in result or []:
        for row in page or []:
            box = row[0]
            text = _clean_line(row[1][0] if len(row) > 1 else '')
            if not text:
                continue
            ys = [pt[1] for pt in box] if box else [0]
            xs = [pt[0] for pt in box] if box else [0]
            items.append((min(ys), min(xs), text))
    items.sort(key=lambda x: (x[0], x[1]))
    return '\n'.join(line for _, _, line in items)


# ──────────────────────────────────────────────────────────────────────
# Tesseract fallback implementation
# ──────────────────────────────────────────────────────────────────────

def _run_tesseract_ocr(image_path: str) -> str:
    """Run Tesseract via pytesseract."""
    text = pytesseract.image_to_string(Image.open(image_path))
    lines = [_clean_line(l) for l in text.splitlines()]
    return '\n'.join(l for l in lines if l)


# ──────────────────────────────────────────────────────────────────────
# Public API  (drop-in replacement – same signature as before)
# ──────────────────────────────────────────────────────────────────────

def run_ocr(image_path: str) -> str:
    """Extract text from an image file using the best available OCR engine.

    Priority:  Google Vision  →  PaddleOCR  →  Tesseract
    """
    # 1) Google Cloud Vision (best quality)
    if _vision_available and _vision_client is not None:
        try:
            text = _run_vision_ocr(image_path)
            if text:
                return text
        except Exception as exc:
            print(f"⚠️  Vision OCR failed ({exc}), falling back")

    # 2) PaddleOCR
    if _paddle_ocr is not None:
        try:
            text = _run_paddle_ocr(image_path)
            if text:
                return text
        except Exception:
            pass

    # 3) Tesseract
    if pytesseract is not None and Image is not None:
        try:
            return _run_tesseract_ocr(image_path)
        except Exception:
            pass

    return ''


def run_ocr_with_bounds(image_path: str) -> List[Tuple[str, list]]:
    """Extract text blocks with bounding boxes (Vision API only).

    Falls back to simple text extraction without bounds if Vision is unavailable.
    """
    if _vision_available and _vision_client is not None:
        try:
            return _run_vision_ocr_with_bounds(image_path)
        except Exception:
            pass

    # Fallback: return the full text as a single block with no bounds
    text = run_ocr(image_path)
    return [(text, [])] if text else []


def get_ocr_engine_name() -> str:
    """Return the name of the currently active OCR engine (for diagnostics)."""
    if _vision_available:
        return "google_vision"
    if _paddle_ocr is not None:
        return "paddleocr"
    if pytesseract is not None:
        return "tesseract"
    return "none"
