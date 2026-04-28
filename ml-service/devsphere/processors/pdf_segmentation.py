from __future__ import annotations

import re
from typing import Dict, List, Optional

import cv2
import numpy as np
from pdf2image import convert_from_path
import vision_ocr as pytesseract  # Google Vision primary, Tesseract fallback


TEXT_CT_STRONG = re.compile(r"\bCURRENT\s+TRANSFORMER\b", re.IGNORECASE)
TEXT_PT_STRONG = re.compile(r"\b(?:POTENTIAL|VOLTAGE)\s+TRANSFORMER\b", re.IGNORECASE)
TEXT_CT_CURRENT_RATIO = re.compile(r"\b\d+(?:\.\d+)?\s*(?:/|:)\s*\d+(?:\.\d+)?\s*A\b", re.IGNORECASE)
TEXT_CT_CURRENT_UNITS = re.compile(r"\b\d+(?:\.\d+)?\s*A\b", re.IGNORECASE)
TEXT_PT_VOLTAGE_RATIO = re.compile(r"\b\d+(?:\.\d+)?\s*(?:kV|KV|V)?\s*/\s*(?:√\s*3|3|SQRT\s*\(?3\)?|SQRT3)\b", re.IGNORECASE)
TEXT_PT_VOLTAGE_PAIR = re.compile(r"\b\d+(?:\.\d+)?\s*(?:kV|KV)\b.*\b\d+(?:\.\d+)?\s*V\b", re.IGNORECASE)
TEXT_PT_VOLTAGE_TWO_VALUES = re.compile(r"\b\d+(?:\.\d+)?\s*(?:kV|KV)\b.*\b\d+(?:\.\d+)?\s*(?:V|KV)\b", re.IGNORECASE)
TEXT_SQRT3 = re.compile(r"√\s*3|SQRT\s*\(?3\)?|SQRT3", re.IGNORECASE)


def normalize_ocr_text(text: str) -> str:
    normalized = (text or "").upper()
    normalized = normalized.replace("K V", "KV")
    normalized = normalized.replace("V / 3", "V/3")
    normalized = normalized.replace("KV / 3", "KV/3")
    normalized = normalized.replace("SQRT 3", "SQRT3")
    normalized = normalized.replace("SQRT(3)", "SQRT3")
    normalized = normalized.replace("√ 3", "√3")
    normalized = normalized.replace("√3", "√3")
    return re.sub(r"\s+", " ", normalized).strip()


def crop_title_block(image):
    height_px, width_px = image.shape[:2]
    top = int(height_px * 0.6)
    left = int(width_px * 0.5)
    return image[top:height_px, left:width_px]


def extract_text(image) -> str:
    def _preprocess(frame):
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        gray = cv2.equalizeHist(gray)
        gray = cv2.GaussianBlur(gray, (5, 5), 0)
        _, thresh = cv2.threshold(gray, 150, 255, cv2.THRESH_BINARY)
        return thresh

    crops = [crop_title_block(image), image]
    collected = []

    for crop in crops:
        if crop is None or crop.size == 0:
            continue
        try:
            text = pytesseract.image_to_string(_preprocess(crop), config=r"--oem 3 --psm 6") or ""
        except Exception:
            text = ""
        cleaned = " ".join(text.split())
        if cleaned:
            collected.append(cleaned)

    if not collected:
        return ""

    combined = "\n".join(dict.fromkeys(collected))
    return combined


def detect_vertical_structure(image) -> bool:
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 60, 180)
    lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=80, minLineLength=max(gray.shape[0] // 5, 50), maxLineGap=12)
    if lines is None:
        return False

    vertical_count = 0
    for line in lines:
      x1, y1, x2, y2 = line[0]
      dx = abs(x2 - x1)
      dy = abs(y2 - y1)
      if dy > dx * 2 and dy > 30:
          vertical_count += 1

    return vertical_count >= 3


def extract_features(image) -> Dict[str, object]:
    height_px, width_px = image.shape[:2]
    return {
        "height_px": int(height_px),
        "width_px": int(width_px),
        "insulator_present": detect_vertical_structure(image),
    }


def classify_page(text: str, features: Optional[Dict[str, object]] = None) -> Dict[str, object]:
    features = features or {}
    text_u = normalize_ocr_text(text)
    print("---- OCR TEXT ----")
    print(text_u[:500])

    pt_strong = bool(TEXT_PT_STRONG.search(text_u))
    pt_ratio = bool(TEXT_PT_VOLTAGE_RATIO.search(text_u) or TEXT_PT_VOLTAGE_PAIR.search(text_u) or TEXT_PT_VOLTAGE_TWO_VALUES.search(text_u))
    pt_sqrt = bool(TEXT_SQRT3.search(text_u))
    ct_strong = bool(TEXT_CT_STRONG.search(text_u))
    ct_ratio = bool(TEXT_CT_CURRENT_RATIO.search(text_u))
    ct_units = bool(TEXT_CT_CURRENT_UNITS.search(text_u))

    signals = {
        "strong_ct": ct_strong,
        "strong_pt": pt_strong or pt_sqrt or pt_ratio,
        "ct_ratio": ct_ratio,
        "pt_ratio": pt_ratio,
        "ct_units": ct_units,
        "sqrt3": pt_sqrt,
        "visual_ct": False,
    }

    if signals["strong_pt"]:
        if pt_strong:
            result = {"type": "PT", "confidence": 0.99, "signals": signals}
            print("FINAL CLASSIFICATION:", result)
            return result

        if pt_sqrt:
            result = {"type": "PT", "confidence": 0.95, "signals": signals}
            print("FINAL CLASSIFICATION:", result)
            return result

        if pt_ratio:
            result = {"type": "PT", "confidence": 0.9, "signals": signals}
            print("FINAL CLASSIFICATION:", result)
            return result

    if ct_strong and not signals["strong_pt"]:
        result = {"type": "CT", "confidence": 0.99, "signals": signals}
        print("FINAL CLASSIFICATION:", result)
        return result

    if ct_strong and not signals["strong_pt"]:
        result = {"type": "CT", "confidence": 0.99, "signals": signals}
        print("FINAL CLASSIFICATION:", result)
        return result

    if ct_ratio or ct_units:
        # CT current clues are only allowed when no PT clues exist.
        if signals["strong_pt"]:
            result = {"type": "PT", "confidence": 0.9 if pt_ratio else 0.95, "signals": signals}
            print("FINAL CLASSIFICATION:", result)
            return result

        height_px = int(features.get("height_px", 0) or 0)
        width_px = int(features.get("width_px", 1) or 1)
        aspect_ratio = height_px / max(width_px, 1)
        signals["visual_ct"] = bool(aspect_ratio > 1.6 or features.get("insulator_present"))

        confidence = 0.7
        if signals["ct_ratio"]:
            confidence = 0.8
        if signals["visual_ct"] and confidence < 0.8:
            confidence = 0.75

        result = {"type": "CT", "confidence": round(confidence, 2), "signals": signals}
        print("FINAL CLASSIFICATION:", result)
        return result

    result = {"type": "UNKNOWN", "confidence": 0.3, "signals": signals}
    print("FINAL CLASSIFICATION:", result)
    return result


def process_pdf(pdf_path: str) -> List[Dict[str, object]]:
    images = convert_from_path(pdf_path)
    results: List[Dict[str, object]] = []

    for i, img in enumerate(images):
        img_np = np.array(img)
        if len(img_np.shape) == 3 and img_np.shape[2] == 3:
            bgr = cv2.cvtColor(img_np, cv2.COLOR_RGB2BGR)
        else:
            bgr = cv2.cvtColor(img_np, cv2.COLOR_RGB2BGR)

        text = extract_text(bgr)
        features = extract_features(bgr)
        classification = classify_page(text, features)

        results.append({
            "page": i + 1,
            "type": classification["type"],
            "confidence": classification["confidence"],
            "signals": classification["signals"],
            "text_excerpt": " ".join(text.split())[:280],
        })

    return results


def group_pages(results: List[Dict[str, object]]) -> List[Dict[str, object]]:
    groups: List[Dict[str, object]] = []
    current = None

    for r in results:
        if r["type"] == "UNKNOWN":
            continue

        if not current:
            current = {"type": r["type"], "pages": [r["page"]]}
            continue

        if r["type"] == current["type"] and r["page"] == current["pages"][-1] + 1:
            current["pages"].append(r["page"])
        else:
            groups.append({
                "type": current["type"],
                "pages": current["pages"],
                "page_range": f"{current['pages'][0]}-{current['pages'][-1]}",
                "confidence": round(sum(float(x.get('confidence', 0.0)) for x in results if x['page'] in current['pages']) / max(len(current['pages']), 1), 3),
            })
            current = {"type": r["type"], "pages": [r["page"]]}

    if current:
        groups.append({
            "type": current["type"],
            "pages": current["pages"],
            "page_range": f"{current['pages'][0]}-{current['pages'][-1]}",
            "confidence": round(sum(float(x.get('confidence', 0.0)) for x in results if x['page'] in current['pages']) / max(len(current['pages']), 1), 3),
        })

    return groups
