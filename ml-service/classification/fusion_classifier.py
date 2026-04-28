import re

import cv2

from .text_classifier import classify_text
from .vision_classifier import classify_image

PT_STRONG_RE = re.compile(r"\b(POTENTIAL\s+TRANSFORMER|VOLTAGE\s+TRANSFORMER|\bPT\b)\b", re.IGNORECASE)
CT_STRONG_RE = re.compile(r"\b(CURRENT\s+TRANSFORMER|\bCT\b)\b", re.IGNORECASE)
SQRT3_RE = re.compile(r"√\s*3|SQRT\s*\(?3\)?|SQRT3", re.IGNORECASE)
PT_RATIO_RE = re.compile(r"\b\d+(?:\.\d+)?\s*(?:kV|KV)\b.*\b\d+(?:\.\d+)?\s*(?:V|KV)\b|\b\d+(?:\.\d+)?\s*(?:kV|KV|V)?\s*/\s*(?:√\s*3|3|SQRT\s*\(?3\)?|SQRT3)\b", re.IGNORECASE)
CT_CURRENT_RE = re.compile(r"\b\d+(?:\.\d+)?\s*A\b", re.IGNORECASE)


def get_regions(image):
    h, w = image.shape[:2]

    return {
        "full": image,
        "title_block": image[int(h * 0.6):h, int(w * 0.5):w],
        "top_header": image[0:int(h * 0.3), :],
    }


def _normalize_text(text: str) -> str:
    cleaned = (text or '').upper()
    cleaned = cleaned.replace('K V', 'KV')
    cleaned = cleaned.replace('SQRT 3', 'SQRT3')
    cleaned = cleaned.replace('SQRT(3)', 'SQRT3')
    cleaned = cleaned.replace('√ 3', '√3')
    return re.sub(r'\s+', ' ', cleaned).strip()


def _preprocess_for_ocr(img):
    try:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        gray = cv2.equalizeHist(gray)
        gray = cv2.GaussianBlur(gray, (5, 5), 0)
        _, thresh = cv2.threshold(gray, 150, 255, cv2.THRESH_BINARY)
        return thresh
    except Exception:
        return img


def _ocr_image(img) -> str:
    try:
        import vision_ocr as pytesseract  # Google Vision primary, Tesseract fallback

        if img is None or getattr(img, 'size', 0) == 0:
            return ''

        text = pytesseract.image_to_string(_preprocess_for_ocr(img), config='--oem 3 --psm 6')
        return (text or '').strip()
    except Exception:
        return ''


def classify(image_path: str, ocr_text: str):
    image = cv2.imread(image_path, cv2.IMREAD_COLOR)
    if image is None:
        provided_text = _normalize_text((ocr_text or '').strip())
        tr = classify_text(provided_text)
        vr = {'type': 'UNKNOWN', 'fill_type': 'unknown', 'type_scores': {'CT': 0.0, 'PT': 0.0, 'POWER': 0.0}, 'fill_scores': {}, 'confidence': 0.1, 'method': 'failed'}
        return {
            'type': 'UNKNOWN',
            'fill_type': tr.get('fill_type', 'unknown'),
            'confidence': 0.1,
            'fused_scores': {'CT': 0.0, 'PT': 0.0, 'POWER': 0.0},
            'text_result': tr,
            'vision_result': vr,
            'ocr_text': provided_text,
            'debug': {'error': 'unable to read image', 'ocr_text': provided_text, 'region_texts': {}},
        }

    regions = get_regions(image)
    region_weights = {'full': 1, 'title_block': 3, 'top_header': 2}
    scores = {'CT': 0.0, 'PT': 0.0}
    region_texts = {}
    combined_parts = []

    # If upstream OCR text is provided, keep it as an extra low-weight source.
    provided_text = _normalize_text((ocr_text or '').strip())
    if provided_text:
        combined_parts.append(provided_text)

    for region_name, region_img in regions.items():
        region_text = _normalize_text(_ocr_image(region_img))
        region_texts[region_name] = region_text[:200]
        if region_text:
            combined_parts.append(region_text)

        weight = region_weights.get(region_name, 1)

        if PT_STRONG_RE.search(region_text):
            scores['PT'] += 10 * weight
        if SQRT3_RE.search(region_text):
            scores['PT'] += 6 * weight
        if PT_RATIO_RE.search(region_text):
            scores['PT'] += 4 * weight

        # CT current-unit patterns are intentionally weaker than PT cues.
        if CT_STRONG_RE.search(region_text):
            scores['CT'] += 4 * weight
        if CT_CURRENT_RE.search(region_text):
            scores['CT'] += 2 * weight

    combined_text = _normalize_text(' '.join(combined_parts))
    tr = classify_text(combined_text)
    vr = classify_image(image_path)

    debug = {
        'ocr_text': combined_text,
        'region_texts': region_texts,
        'text_result': tr,
        'vision_result': vr,
    }

    print('DEBUG TEXTS:', region_texts)
    print('SCORES:', scores)

    # PT should always override if any strong PT evidence exists.
    if scores['PT'] > 0 and scores['PT'] >= scores['CT']:
        confidence = min(0.99, round(scores['PT'] / max(scores['PT'] + scores['CT'], 1e-6), 2))
        return {
            'type': 'PT',
            'fill_type': tr.get('fill_type', 'unknown'),
            'confidence': confidence if confidence >= 0.9 else 0.9,
            'fused_scores': {'CT': round(scores['CT'], 3), 'PT': round(scores['PT'], 3), 'POWER': 0.0},
            'text_result': tr,
            'vision_result': vr,
            'ocr_text': combined_text,
            'debug': debug,
        }

    if scores['CT'] > 0 and scores['PT'] == 0:
        confidence = min(0.8, round(scores['CT'] / max(scores['CT'], 1e-6), 2))
        return {
            'type': 'CT',
            'fill_type': tr.get('fill_type', 'unknown'),
            'confidence': confidence,
            'fused_scores': {'CT': round(scores['CT'], 3), 'PT': 0.0, 'POWER': 0.0},
            'text_result': tr,
            'vision_result': vr,
            'ocr_text': combined_text,
            'debug': debug,
        }

    return {
        'type': 'UNKNOWN',
        'fill_type': tr.get('fill_type', 'unknown'),
        'confidence': 0.3,
        'fused_scores': {'CT': round(scores['CT'], 3), 'PT': round(scores['PT'], 3), 'POWER': 0.0},
        'text_result': tr,
        'vision_result': vr,
        'ocr_text': combined_text,
        'debug': debug,
    }
