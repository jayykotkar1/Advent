"""
Image validation service for transformer digital twin pipeline.
Includes drawing-aware preprocessing, optional OCR checks, CLIP scoring,
and rule-based structure heuristics for engineering diagrams.
"""

import threading
import importlib
import re
from typing import Dict, List, Tuple

try:
    np = importlib.import_module("numpy")
except Exception:  # pragma: no cover - optional dependency
    np = None

try:
    cv2 = importlib.import_module("cv2")
except Exception:  # pragma: no cover - optional dependency
    cv2 = None

try:
    torch = importlib.import_module("torch")
    transformers = importlib.import_module("transformers")
    CLIPModel = transformers.CLIPModel
    CLIPProcessor = transformers.CLIPProcessor
except Exception:  # pragma: no cover - optional dependency
    torch = None
    CLIPModel = None
    CLIPProcessor = None

try:
    Image = importlib.import_module("PIL.Image")
except Exception:  # pragma: no cover - optional dependency
    Image = None

try:
    import vision_ocr as pytesseract  # Google Vision primary, Tesseract fallback
except Exception:  # pragma: no cover - optional dependency
    pytesseract = None


MODEL_NAME = "openai/clip-vit-base-patch32"
VALID_THRESHOLD = 0.22

MODE_DRAWING_HINTS = (
    "view",
    "section",
    "kv",
    "ratio",
    "current",
    "voltage",
    "ct",
    "pt",
)

OCR_KEYWORDS = {
    "transformer",
    "current transformer",
    "potential transformer",
    "instrument transformer",
    "ct",
    "pt",
    "kv",
    "kva",
    "ratio",
    "burden",
    "bushing",
    "oil cooled",
    "outdoor",
    "section",
    "view",
}

# (label, prompt) tuples used for zero-shot scoring.
CANDIDATE_PROMPTS: List[Tuple[str, str]] = [
    ("transformer", "a photograph of an electrical power transformer in a substation"),
    ("transformer", "an instrument transformer equipment close-up"),
    ("engineering_drawing", "an engineering drawing of an electrical transformer"),
    ("engineering_drawing", "a CAD schematic of transformer winding and bushings"),
    ("non_transformer", "a portrait photo of a person"),
    ("non_transformer", "a screenshot of software user interface"),
    ("non_transformer", "a landscape photo of nature"),
    ("non_transformer", "a random household object"),
]

_POSITIVE_LABELS = {"transformer", "engineering_drawing"}

_model = None
_processor = None
_model_lock = threading.Lock()


def _get_model_bundle():
    if CLIPModel is None or CLIPProcessor is None:
        raise RuntimeError("CLIP dependencies are not installed")

    global _model, _processor
    if _model is not None and _processor is not None:
        return _model, _processor

    with _model_lock:
        if _model is None or _processor is None:
            _processor = CLIPProcessor.from_pretrained(MODEL_NAME)
            _model = CLIPModel.from_pretrained(MODEL_NAME)
            _model.eval()

    return _model, _processor


def _bgr_to_pil(image_bgr):
    if cv2 is None:
        return Image.fromarray(image_bgr[:, :, ::-1])

    rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
    return Image.fromarray(rgb)


def _to_rgb_image(image_input):
    if hasattr(image_input, "convert"):
        return image_input.convert("RGB")

    if cv2 is not None and np is not None and hasattr(image_input, "shape"):
        return _bgr_to_pil(image_input)

    raise ValueError("Unsupported image input")


def _fallback_validation(image_bgr) -> Dict:
    image = _to_rgb_image(image_bgr)
    pixels = list(image.getdata())

    grayscale = [sum(pixel[:3]) / 3.0 for pixel in pixels]
    if not grayscale:
        return {
            "is_valid": False,
            "confidence": 0.0,
            "label": "non_transformer",
            "top_prompt_confidence": 0.0,
            "fallback_used": True,
        }

    width, height = image.size
    dark_pixels = sum(1 for value in grayscale if value < 245)
    dark_ratio = dark_pixels / max(len(grayscale), 1)

    row_diffs = []
    for y in range(1, height):
        row_prev = grayscale[(y - 1) * width:y * width]
        row_curr = grayscale[y * width:(y + 1) * width]
        row_diffs.append(sum(abs(curr - prev) for prev, curr in zip(row_prev, row_curr)) / max(width, 1))

    col_diffs = []
    for y in range(height):
        row = grayscale[y * width:(y + 1) * width]
        for x in range(1, width):
            col_diffs.append(abs(row[x] - row[x - 1]))

    edge_energy = (sum(row_diffs) / max(len(row_diffs), 1) + sum(col_diffs) / max(len(col_diffs), 1)) / 2.0

    mean = sum(grayscale) / len(grayscale)
    variance = sum((value - mean) ** 2 for value in grayscale) / len(grayscale)
    contrast = (variance ** 0.5) / 255.0

    # Engineering drawings and transformer photos both have structure; random UI/screenshots tend to have large flat regions.
    border_likely = width > 0 and height > 0 and (width / max(height, 1) >= 0.6)
    structured_drawing = dark_ratio >= 0.008 and edge_energy >= 4.0
    technical_sheet = dark_ratio >= 0.004 and contrast >= 0.04 and border_likely

    confidence = min(0.97, max(0.18, 0.28 + dark_ratio * 7.5 + edge_energy * 0.05 + contrast * 0.8))
    is_valid = structured_drawing or technical_sheet or edge_energy > 10.0 or contrast > 0.12
    label = "engineering_drawing" if structured_drawing or technical_sheet else ("transformer" if is_valid else "non_transformer")

    return {
        "is_valid": bool(is_valid),
        "confidence": round(confidence, 4),
        "label": label,
        "top_prompt_confidence": round(confidence, 4),
        "fallback_used": True,
        "decision_reason": "fallback_heuristic",
    }


def _to_bgr_array(image_input):
    if np is None:
        return None

    if cv2 is not None and hasattr(image_input, "shape"):
        # Already BGR from cv2.imdecode.
        return image_input

    if hasattr(image_input, "convert"):
        rgb_image = image_input.convert("RGB")
        arr = np.array(rgb_image)
        if cv2 is not None:
            return cv2.cvtColor(arr, cv2.COLOR_RGB2BGR)
        return arr[:, :, ::-1]

    return None


def _preprocess_for_drawing(image_bgr):
    if cv2 is None or np is None:
        return image_bgr

    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    gray = cv2.equalizeHist(gray)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    thick = cv2.dilate(gray, kernel, iterations=1)
    return cv2.cvtColor(thick, cv2.COLOR_GRAY2BGR)


def _extract_ocr_text(image_bgr) -> str:
    if pytesseract is None:
        return ""

    try:
        if cv2 is not None:
            gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
            gray = cv2.equalizeHist(gray)
            binary = cv2.adaptiveThreshold(
                gray,
                255,
                cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                cv2.THRESH_BINARY,
                31,
                11,
            )
            text = pytesseract.image_to_string(binary)
        else:
            pil_img = _to_rgb_image(image_bgr)
            text = pytesseract.image_to_string(pil_img)
        return text or ""
    except Exception:
        return ""


def _score_ocr_text(text: str) -> Tuple[bool, List[str]]:
    lowered = (text or "").lower()
    matches = []
    for keyword in OCR_KEYWORDS:
        if keyword in lowered:
            matches.append(keyword)

    kv_pattern = re.search(r"\b\d{1,3}(?:\.\d+)?\s*kv\b", lowered)
    if kv_pattern and "kv" not in matches:
        matches.append("kv")

    return bool(matches), sorted(set(matches))


def _compute_structure_signals(image_bgr) -> Dict:
    if cv2 is None or np is None:
        return {
            "line_count": 0,
            "edge_density": 0.0,
            "dark_ratio": 0.0,
            "structure_score": 0.0,
        }

    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 50, 150)
    edge_density = float(np.count_nonzero(edges)) / float(max(edges.size, 1))
    dark_ratio = float(np.count_nonzero(gray < 235)) / float(max(gray.size, 1))

    lines = cv2.HoughLinesP(
        edges,
        rho=1,
        theta=np.pi / 180,
        threshold=60,
        minLineLength=35,
        maxLineGap=5,
    )
    line_count = 0 if lines is None else int(len(lines))

    structure_score = min(1.0, (edge_density * 8.5) + (line_count / 90.0) + (dark_ratio * 2.5))

    return {
        "line_count": line_count,
        "edge_density": round(edge_density, 4),
        "dark_ratio": round(dark_ratio, 4),
        "structure_score": round(structure_score, 4),
    }


def _detect_mode(ocr_text: str, structure: Dict) -> str:
    lowered = (ocr_text or "").lower()
    if any(token in lowered for token in MODE_DRAWING_HINTS):
        return "drawing"
    if (
        structure.get("line_count", 0) >= 8
        or structure.get("edge_density", 0.0) >= 0.02
        or (0.002 <= structure.get("dark_ratio", 0.0) <= 0.25 and structure.get("edge_density", 0.0) >= 0.01)
    ):
        return "drawing"
    return "photo"


def _clip_score(image_for_clip) -> Tuple[float, str, float, Dict[str, float]]:
    model, processor = _get_model_bundle()
    prompts = [item[1] for item in CANDIDATE_PROMPTS]
    labels = [item[0] for item in CANDIDATE_PROMPTS]

    inputs = processor(
        text=prompts,
        images=image_for_clip,
        return_tensors="pt",
        padding=True,
    )

    with torch.no_grad():
        outputs = model(**inputs)
        logits_per_image = outputs.logits_per_image
        probabilities = torch.softmax(logits_per_image, dim=1).cpu().numpy().flatten()

    best_idx = int(np.argmax(probabilities))
    best_label = labels[best_idx]
    best_score = float(probabilities[best_idx])
    positive_score = float(sum(prob for label, prob in zip(labels, probabilities) if label in _POSITIVE_LABELS))

    prompt_scores = {
        prompts[idx]: round(float(probabilities[idx]), 4)
        for idx in range(len(prompts))
    }

    return positive_score, best_label, best_score, prompt_scores


def validate_transformer_image(image_bgr) -> Dict:
    bgr = _to_bgr_array(image_bgr)
    if bgr is None:
        return {
            "is_valid": False,
            "confidence": 0.0,
            "label": "non_transformer",
            "top_prompt_confidence": 0.0,
            "fallback_used": True,
            "decision_reason": "image_decode_failed",
        }

    processed_bgr = _preprocess_for_drawing(bgr)
    ocr_text = _extract_ocr_text(processed_bgr)
    ocr_pass, ocr_keywords = _score_ocr_text(ocr_text)
    structure = _compute_structure_signals(processed_bgr)
    mode = _detect_mode(ocr_text, structure)

    if torch is None or CLIPModel is None or CLIPProcessor is None:
        fallback = _fallback_validation(processed_bgr)
        fallback_conf = float(fallback.get("confidence", 0.0))
        structure_pass = bool(structure["structure_score"] >= 0.18)
        fallback.update({
            "mode": mode,
            "ocr_pass": ocr_pass,
            "ocr_keywords": ocr_keywords,
            "ocr_detected": ocr_pass,
            "ocr_text": (ocr_text or "")[:1200],
            "ocr_text_excerpt": (ocr_text or "")[:220],
            "clip_positive_score": 0.0,
            "clip_threshold": VALID_THRESHOLD,
            "line_count": structure["line_count"],
            "edge_density": structure["edge_density"],
            "dark_ratio": structure["dark_ratio"],
            "structure_score": structure["structure_score"],
            "clip_pass": False,
            "structure_pass": structure_pass,
            "accepted_for_pipeline": bool(ocr_pass),
            "low_confidence": fallback_conf < 0.45,
        })
        if ocr_pass:
            fallback["is_valid"] = True
            fallback["label"] = "engineering_drawing" if mode == "drawing" else "transformer"
            fallback["confidence"] = max(float(fallback.get("confidence", 0.0)), 0.55)
            fallback["decision_reason"] = "ocr_keyword_match"
        else:
            fallback["is_valid"] = False
            fallback["label"] = "non_transformer"
            fallback["decision_reason"] = "no_clip_and_no_ocr"
        return fallback

    # Score both original and preprocessed images, then pick the stronger positive score.
    original_pil = _bgr_to_pil(bgr)
    processed_pil = _bgr_to_pil(processed_bgr)

    score_original, label_original, best_original, prompts_original = _clip_score(original_pil)
    score_processed, label_processed, best_processed, prompts_processed = _clip_score(processed_pil)

    if score_processed >= score_original:
        clip_positive = score_processed
        clip_label = label_processed
        clip_top = best_processed
        clip_prompts = prompts_processed
    else:
        clip_positive = score_original
        clip_label = label_original
        clip_top = best_original
        clip_prompts = prompts_original

    clip_pass = clip_positive >= VALID_THRESHOLD
    structure_pass = bool(
        structure["structure_score"] >= 0.18
        or (structure["edge_density"] >= 0.01 and structure["dark_ratio"] >= 0.002)
    )

    hard_reject = bool(clip_positive < 0.15 and not ocr_pass)
    clip_accept = bool(clip_positive >= 0.2)

    if hard_reject:
        is_valid = False
        label = "non_transformer"
        decision_reason = "clip_below_hard_threshold"
    elif ocr_pass:
        is_valid = True
        label = "engineering_drawing" if mode == "drawing" else "transformer"
        decision_reason = "ocr_keyword_match"
    elif clip_accept:
        is_valid = True
        label = clip_label if clip_label in _POSITIVE_LABELS else "transformer"
        decision_reason = "clip_positive_score"
    else:
        is_valid = False
        label = "non_transformer"
        decision_reason = "below_acceptance_threshold"

    confidence = max(
        clip_positive,
        0.7 if ocr_pass else 0.0,
        min(0.55, structure["structure_score"] + 0.1),
    )

    return {
        "is_valid": is_valid,
        "confidence": round(float(confidence), 4),
        "label": label,
        "top_prompt_confidence": round(float(clip_top), 4),
        "clip_positive_score": round(float(clip_positive), 4),
        "clip_threshold": VALID_THRESHOLD,
        "clip_prompts": clip_prompts,
        "mode": mode,
        "ocr_pass": ocr_pass,
        "ocr_detected": ocr_pass,
        "ocr_keywords": ocr_keywords,
        "ocr_text": (ocr_text or "")[:1200],
        "ocr_text_excerpt": (ocr_text or "")[:220],
        "line_count": structure["line_count"],
        "edge_density": structure["edge_density"],
        "dark_ratio": structure["dark_ratio"],
        "structure_score": structure["structure_score"],
        "clip_pass": clip_pass,
        "structure_pass": structure_pass,
        "accepted_for_pipeline": is_valid,
        "low_confidence": confidence < 0.45,
        "fallback_used": False,
        "decision_reason": decision_reason,
    }


# BUG FIX: false positive rejection
ELECTRICAL_HINTS = {
    "transformer", "ct", "pt", "current transformer", "potential transformer",
    "substation", "hv", "kv", "insulator", "switchgear", "bushing"
}

# BUG FIX: false positive rejection
NON_ELECTRICAL_HINTS = {
    "dog", "cat", "person", "face", "mountain", "beach", "food", "car"
}

# BUG FIX: false positive rejection
def prevalidate_electrical_equipment(image_bytes: bytes) -> dict:
    """
    Lightweight pre-check before transformer type classification.
    Returns {"is_electrical": bool, "reason": str}
    """
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception:
        return {"is_electrical": False, "reason": "invalid_image"}

    # 1) OCR keyword hints
    text = ""
    try:
        text = (pytesseract.image_to_string(img) or "").lower()
    except Exception:
        text = ""

    if any(k in text for k in ELECTRICAL_HINTS):
        return {"is_electrical": True, "reason": "ocr_electrical_keywords"}
    if any(k in text for k in NON_ELECTRICAL_HINTS):
        return {"is_electrical": False, "reason": "ocr_non_electrical_keywords"}

    # 2) Optional secondary classifier call if available in your codebase
    #    Example hook (replace with your existing classifier util):
    # label_scores = classify_image_labels(img, ["electrical equipment", "animal", "person", "landscape"])
    # if label_scores["electrical equipment"] >= 0.60:
    #     return {"is_electrical": True, "reason": "secondary_classifier_positive"}
    # return {"is_electrical": False, "reason": "secondary_classifier_negative"}

    # Conservative fallback to avoid false positives
    return {"is_electrical": False, "reason": "no_electrical_indicators"}
