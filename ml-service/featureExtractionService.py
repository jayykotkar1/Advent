"""
Feature extraction service for transformer image-to-digital-twin workflow.
Uses OpenCV when available and falls back to pure-Python image analysis for technical drawings.
"""

from typing import Dict, Tuple, Any
import importlib
import re

try:
    cv2 = importlib.import_module("cv2")
except Exception:  # pragma: no cover - optional dependency
    cv2 = None

try:
    np = importlib.import_module("numpy")
except Exception:  # pragma: no cover - optional dependency
    np = None

try:
    Image = importlib.import_module("PIL.Image")
except Exception:  # pragma: no cover - optional dependency
    Image = None


EXTRACTION_CONFIG = {
    "top_region_ratio": 0.35,
    "min_component_area_ratio": 0.0008,
    "max_component_area_ratio": 0.08,
    "bushing_merge_distance_ratio": 0.06,
    "page_border_ratio": 0.92,
}


def _largest_contour_bbox(image_bgr) -> Tuple[int, int, int, int, float, float]:
    if cv2 is None or np is None:
        return _largest_bbox_fallback(image_bgr)

    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    blur = cv2.GaussianBlur(gray, (5, 5), 0)

    edges = cv2.Canny(blur, 50, 150)
    edges = cv2.dilate(edges, np.ones((3, 3), np.uint8), iterations=1)

    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    if not contours:
        height, width = gray.shape[:2]
        return 0, 0, width, height, float(width * height), 0.0

    img_h, img_w = gray.shape[:2]
    page_border_ratio = EXTRACTION_CONFIG["page_border_ratio"]

    candidate_contours = []
    for contour in contours:
        area = float(cv2.contourArea(contour))
        if area <= 0:
            continue

        x, y, w, h = cv2.boundingRect(contour)
        if w >= img_w * page_border_ratio and h >= img_h * page_border_ratio:
            # Ignore the outer sheet border so we can analyze the actual transformer object.
            continue

        perimeter = float(cv2.arcLength(contour, True))
        circularity = (4.0 * np.pi * area / (perimeter * perimeter)) if perimeter > 0 else 0.0
        candidate_contours.append((area, x, y, w, h, circularity))

    if candidate_contours:
        _, x, y, w, h, circularity = max(candidate_contours, key=lambda item: item[0])
        return x, y, w, h, float(w * h), circularity

    largest = max(contours, key=cv2.contourArea)
    area = float(cv2.contourArea(largest))
    perimeter = float(cv2.arcLength(largest, True))

    x, y, w, h = cv2.boundingRect(largest)
    circularity = (4.0 * np.pi * area / (perimeter * perimeter)) if perimeter > 0 else 0.0

    return x, y, w, h, area, circularity


def _image_to_rgb_grid(image_input):
    if Image is not None and hasattr(image_input, "convert"):
        rgb = image_input.convert("RGB")
        width, height = rgb.size
        pixels = list(rgb.getdata())
        rows = [pixels[index:index + width] for index in range(0, len(pixels), width)]
        return rows, width, height

    if hasattr(image_input, "shape") and len(image_input.shape) >= 2:
        height, width = image_input.shape[:2]
        if len(image_input.shape) == 3:
            rows = [
                [tuple(int(channel) for channel in image_input[y, x][:3]) for x in range(width)]
                for y in range(height)
            ]
        else:
            rows = [[(int(image_input[y, x]),) * 3 for x in range(width)] for y in range(height)]
        return rows, width, height

    raise ValueError("Unsupported image input")


def _largest_bbox_fallback(image_input) -> Tuple[int, int, int, int, float, float]:
    rows, width, height = _image_to_rgb_grid(image_input)

    left = int(width * 0.05)
    right = int(width * 0.78)
    top = int(height * 0.06)
    bottom = int(height * 0.88)

    min_x, min_y = width, height
    max_x, max_y = 0, 0
    dark_count = 0

    for y in range(top, bottom):
        for x in range(left, right):
            pixel = rows[y][x]
            gray = int(sum(pixel[:3]) / 3)
            if gray < 240:
                dark_count += 1
                if x < min_x:
                    min_x = x
                if y < min_y:
                    min_y = y
                if x > max_x:
                    max_x = x
                if y > max_y:
                    max_y = y

    if dark_count == 0:
        return left, top, max(1, right - left), max(1, bottom - top), float((right - left) * (bottom - top)), 0.0

    w = max(1, max_x - min_x + 1)
    h = max(1, max_y - min_y + 1)
    area = float(dark_count)
    perimeter = float(2 * (w + h))
    circularity = (4.0 * 3.141592653589793 * area / (perimeter * perimeter)) if perimeter > 0 else 0.0

    return min_x, min_y, w, h, area, circularity


def _infer_shape(circularity: float, contour_area: float, bbox_area: float) -> str:
    rectangularity = contour_area / bbox_area if bbox_area > 0 else 0.0

    # Cylindrical objects produce higher circularity and lower rectangularity than boxy tanks.
    if circularity >= 0.42 and rectangularity <= 0.82:
        return "cylindrical"

    return "box"


def _infer_orientation(width: int, height: int) -> str:
    ratio = height / max(width, 1)
    if ratio >= 1.12:
        return "vertical"
    if ratio <= 0.88:
        return "horizontal"
    return "vertical"


def _count_bushings_fallback(image_input, x: int, y: int, w: int, h: int) -> int:
    rows, _, _ = _image_to_rgb_grid(image_input)

    top_h = max(int(h * EXTRACTION_CONFIG["top_region_ratio"]), 1)
    start_y = max(y, 0)
    end_y = min(y + top_h, len(rows))
    start_x = max(x, 0)
    end_x = min(x + w, len(rows[0]))

    column_activity = []
    for col in range(start_x, end_x):
        dark_pixels = 0
        for row in range(start_y, end_y):
            pixel = rows[row][col]
            gray = int(sum(pixel[:3]) / 3)
            if gray < 220:
                dark_pixels += 1
        column_activity.append(dark_pixels)

    if not column_activity:
        return 1

    threshold = max(2, int(top_h * 0.05))
    smoothed = []
    for idx, value in enumerate(column_activity):
        window = column_activity[max(0, idx - 2):min(len(column_activity), idx + 3)]
        smoothed.append(sum(window) / len(window))

    segments = 0
    in_segment = False
    for value in smoothed:
        if value >= threshold and not in_segment:
            segments += 1
            in_segment = True
        elif value < threshold * 0.6:
            in_segment = False

    return max(1, min(segments, 8))


def _count_bushings(image_bgr: Any, x: int, y: int, w: int, h: int, contour_area: float) -> int:
    if cv2 is None or np is None:
        return _count_bushings_fallback(image_bgr, x, y, w, h)

    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    roi = gray[y:y + h, x:x + w]

    if roi.size == 0:
        return 1

    top_h = max(int(h * EXTRACTION_CONFIG["top_region_ratio"]), 1)
    top_roi = roi[:top_h, :]

    thresh = cv2.adaptiveThreshold(
        top_roi,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        21,
        3,
    )

    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    clean = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel, iterations=1)

    num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(clean, connectivity=8)

    min_area = max(int(contour_area * EXTRACTION_CONFIG["min_component_area_ratio"]), 8)
    max_area = max(int(contour_area * EXTRACTION_CONFIG["max_component_area_ratio"]), min_area + 1)

    candidate_centers = []
    for idx in range(1, num_labels):
        area = int(stats[idx, cv2.CC_STAT_AREA])
        bw = int(stats[idx, cv2.CC_STAT_WIDTH])
        bh = int(stats[idx, cv2.CC_STAT_HEIGHT])

        if area < min_area or area > max_area:
            continue

        aspect = bh / max(bw, 1)
        if aspect < 0.35:
            continue

        cx, _ = centroids[idx]
        candidate_centers.append(float(cx))

    if not candidate_centers:
        return 1

    candidate_centers.sort()
    merged = [candidate_centers[0]]
    merge_distance = max(w * EXTRACTION_CONFIG["bushing_merge_distance_ratio"], 5)

    for cx in candidate_centers[1:]:
        if abs(cx - merged[-1]) > merge_distance:
            merged.append(cx)

    count = len(merged)
    return max(1, min(count, 8))


def _infer_type(shape: str, orientation: str, bushings: int, height_ratio: float) -> Tuple[str, float]:
    score = {"CT": 0.0, "PT": 0.0, "POWER": 0.0}

    if shape == "cylindrical":
        score["PT"] += 0.45
    else:
        score["CT"] += 0.25
        score["POWER"] += 0.2

    if bushings <= 2:
        score["PT"] += 0.2
        score["CT"] += 0.2 if height_ratio > 1.6 else 0.0
    elif bushings >= 4:
        score["CT"] += 0.35
        score["POWER"] += 0.2
    else:
        score["POWER"] += 0.15
        score["CT"] += 0.1 if shape == "box" else 0.0

    if orientation == "vertical":
        score["PT"] += 0.05
        score["CT"] += 0.2
    else:
        score["POWER"] += 0.2
        score["CT"] += 0.1

    if height_ratio > 2.0:
        score["PT"] += 0.15
        score["CT"] += 0.15
    elif height_ratio < 1.05:
        score["POWER"] += 0.15

    if shape == "box" and orientation == "vertical" and height_ratio >= 1.4:
        score["CT"] += 0.35

    if shape == "box" and height_ratio >= 1.8 and bushings <= 3:
        score["CT"] += 0.45
        score["POWER"] += 0.05

    inferred_type = max(score, key=score.get)
    confidence = min(0.96, 0.55 + score[inferred_type])

    return inferred_type, round(confidence, 4)


def _extract_type_from_text(ocr_text: str) -> Tuple[str, float]:
    lowered = (ocr_text or "").lower()
    if not lowered:
        return "", 0.0

    if "current transformer" in lowered or re.search(r"\bct\b", lowered):
        return "CT", 0.84
    if (
        "potential transformer" in lowered
        or "voltage transformer" in lowered
        or re.search(r"\bpt\b", lowered)
    ):
        return "PT", 0.84
    if "power transformer" in lowered or "kva" in lowered:
        return "POWER", 0.72

    return "", 0.0


def _extract_numeric_bushing_hint(ocr_text: str) -> int:
    lowered = (ocr_text or "").lower()
    if not lowered:
        return 0

    match = re.search(r"\b([1-8])\s*(?:x\s*)?bushings?\b", lowered)
    if match:
        return int(match.group(1))

    return 0


def _extract_dimension_hints(ocr_text: str) -> Dict:
    lowered = (ocr_text or "").lower()
    candidates = re.findall(r"\b(\d{2,5}(?:\.\d+)?)\s*(mm|cm|m)\b", lowered)

    values_mm = []
    for raw_value, unit in candidates[:8]:
        value = float(raw_value)
        if unit == "cm":
            value *= 10.0
        elif unit == "m":
            value *= 1000.0
        values_mm.append(round(value, 2))

    if not values_mm:
        return {
            "approx_dimensions_mm": [],
            "max_dimension_mm": None,
            "min_dimension_mm": None,
        }

    return {
        "approx_dimensions_mm": values_mm,
        "max_dimension_mm": max(values_mm),
        "min_dimension_mm": min(values_mm),
    }


def _extract_structure_from_text(ocr_text: str) -> str:
    lowered = (ocr_text or "").lower()
    if "vertical" in lowered or "section" in lowered or "view" in lowered:
        return "vertical"
    if "horizontal" in lowered:
        return "horizontal"
    return "vertical"


def extract_transformer_features(image_bgr, mode: str = "photo", ocr_text: str = "") -> Dict:
    if hasattr(image_bgr, "size") and hasattr(image_bgr, "convert"):
        img_w, img_h = image_bgr.size
    else:
        img_h, img_w = image_bgr.shape[:2]

    x, y, w, h, contour_area, circularity = _largest_contour_bbox(image_bgr)
    bbox_area = float(w * h)

    shape = _infer_shape(circularity, contour_area, bbox_area)
    orientation = _infer_orientation(w, h)
    bushings = _count_bushings(image_bgr, x, y, w, h, contour_area)

    height_ratio = round(h / max(w, 1), 4)
    width_ratio = round(w / max(h, 1), 4)
    footprint_ratio = round(bbox_area / max(float(img_w * img_h), 1.0), 4)

    transformer_type, confidence = _infer_type(shape, orientation, bushings, height_ratio)
    text_type, text_type_confidence = _extract_type_from_text(ocr_text)
    text_bushing_hint = _extract_numeric_bushing_hint(ocr_text)
    dimension_hints = _extract_dimension_hints(ocr_text)

    resolved_mode = (mode or "photo").lower()
    if resolved_mode not in {"drawing", "photo"}:
        resolved_mode = "photo"

    if resolved_mode == "drawing":
        structure_from_text = _extract_structure_from_text(ocr_text)
        final_type = text_type or transformer_type
        final_bushings = text_bushing_hint if text_bushing_hint > 0 else bushings
        final_orientation = structure_from_text or orientation

        if text_type:
            confidence = max(confidence, text_type_confidence)
        else:
            confidence = max(confidence * 0.86, 0.52)

        # Drawings generally represent clean engineering dimensions and a vertical elevation view.
        return {
            "type": final_type,
            "mode": "drawing",
            "shape": "cylindrical" if final_type == "PT" else "box",
            "height_ratio": height_ratio,
            "width_ratio": width_ratio,
            "bushings": int(max(1, min(final_bushings, 8))),
            "orientation": final_orientation,
            "structure": final_orientation,
            "vertical_structure": final_orientation == "vertical",
            "relative_dimensions": {
                "bbox_width_ratio": round(w / max(img_w, 1), 4),
                "bbox_height_ratio": round(h / max(img_h, 1), 4),
                "footprint_ratio": footprint_ratio,
            },
            "approximate_dimensions": dimension_hints,
            "confidence": round(min(0.98, max(confidence, 0.5)), 4),
            "signals": {
                "ocr_type_detected": bool(text_type),
                "ocr_bushing_hint": int(text_bushing_hint),
            },
        }

    return {
        "type": transformer_type,
        "mode": "photo",
        "shape": shape,
        "height_ratio": height_ratio,
        "width_ratio": width_ratio,
        "bushings": int(bushings),
        "orientation": orientation,
        "structure": orientation,
        "vertical_structure": orientation == "vertical",
        "relative_dimensions": {
            "bbox_width_ratio": round(w / max(img_w, 1), 4),
            "bbox_height_ratio": round(h / max(img_h, 1), 4),
            "footprint_ratio": footprint_ratio,
        },
        "approximate_dimensions": dimension_hints,
        "confidence": confidence,
        "signals": {
            "ocr_type_detected": bool(text_type),
            "ocr_bushing_hint": int(text_bushing_hint),
        },
    }
