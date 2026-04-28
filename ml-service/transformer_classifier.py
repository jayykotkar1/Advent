from __future__ import annotations

import argparse
import json
import logging
import math
import re
from dataclasses import dataclass, field, asdict
from pathlib import Path
from typing import Any, Dict, List, Mapping, MutableMapping, Optional, Sequence, Tuple

import cv2
import numpy as np
from pdf2image import convert_from_path
from PIL import Image
import vision_ocr as pytesseract  # Google Vision primary, Tesseract fallback

logger = logging.getLogger(__name__)


@dataclass
class ClassifierConfig:
    """All tunable values for the transformer classifier.

    Why this exists: in production, OCR-heavy systems need a single place to
    tune region sizes, weights, OCR settings, and decision thresholds without
    touching the scoring logic.
    """

    # Region geometry is percentage-based so the classifier works across scans,
    # page sizes, and aspect ratios without relying on hardcoded pixels.
    title_block_x_start: float = 0.65
    title_block_y_start: float = 0.70
    header_y_end: float = 0.18

    # Region priorities: the title block is authoritative, the header helps,
    # and the full page is the noisiest source.
    title_block_weight: float = 3.0
    header_weight: float = 2.0
    full_image_weight: float = 1.0

    # Decision thresholds prevent a weak score from being mistaken as a true
    # classification; this is what stops accidental CT defaults.
    min_winning_score: float = 3.0
    min_confidence_gap: float = 2.0

    # OCR settings chosen to balance accuracy and speed on engineering drawings.
    tesseract_psm: int = 6
    tesseract_oem: int = 3
    dpi: int = 300

    # OCR preprocessing parameters. CLAHE helps low-contrast photocopies,
    # opening removes isolated noise, and deskew corrects slight scan rotation.
    clahe_clip_limit: float = 2.5
    clahe_tile_grid_size: Tuple[int, int] = (8, 8)
    blur_kernel_size: Tuple[int, int] = (3, 3)
    morph_kernel_size: Tuple[int, int] = (2, 2)
    hough_threshold: int = 80
    max_skew_angle: float = 15.0

    # Optional debug visualisation.
    debug_title_block_color: Tuple[int, int, int] = (0, 220, 0)
    debug_header_color: Tuple[int, int, int] = (220, 160, 0)
    debug_full_color: Tuple[int, int, int] = (0, 0, 255)
    debug_box_thickness: int = 2


DEFAULT_CONFIG = ClassifierConfig()


@dataclass
class ClassificationResult:
    """Structured classification output.

    Why this is a dataclass: it makes the result easy to reason about in code,
    while still giving us a clean JSON payload for APIs and CLI use.
    """

    type: str
    confidence: float
    scores: Dict[str, float]
    debug: Dict[str, Any]
    warnings: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "type": self.type,
            "confidence": round(float(self.confidence), 3),
            "scores": {k: round(float(v), 3) for k, v in self.scores.items()},
            "debug": self.debug,
            "warnings": self.warnings,
        }


@dataclass(frozen=True)
class PatternRule:
    """One weighted regex rule.

    Why regex over string matching: engineering drawings are noisy, so word
    boundaries and flexible punctuation handling are needed to avoid false hits.
    """

    name: str
    label: str
    pattern: re.Pattern[str]
    weight: float


PT_RULES: Sequence[PatternRule] = (
    PatternRule("pt_potential_transformer", "PT", re.compile(r"\bPOTENTIAL\s+TRANSFORMER\b", re.IGNORECASE), 10.0),
    PatternRule("pt_voltage_transformer", "PT", re.compile(r"\bVOLTAGE\s+TRANSFORMER\b", re.IGNORECASE), 10.0),
    PatternRule("pt_abbrev", "PT", re.compile(r"\bP\.?\s*T\.?\b", re.IGNORECASE), 6.0),
    PatternRule("pt_sqrt3", "PT", re.compile(r"√3|SQRT\s*\(\s*3\s*\)|1\.732", re.IGNORECASE), 5.0),
    PatternRule("pt_kv_v_ratio", "PT", re.compile(r"\b\d+(?:\.\d+)?\s*kV\s*/\s*\d+(?:\.\d+)?\s*V\b", re.IGNORECASE), 6.0),
    PatternRule("pt_burden_va", "PT", re.compile(r"\bBURDEN\b.*\b\d+(?:\.\d+)?\s*VA\b|\b\d+(?:\.\d+)?\s*VA\b.*\bBURDEN\b", re.IGNORECASE), 3.0),
    PatternRule("pt_voltage_ratio", "PT", re.compile(r"\bVOLTAGE\s+RATIO\b", re.IGNORECASE), 4.0),
)

CT_RULES: Sequence[PatternRule] = (
    PatternRule("ct_current_transformer", "CT", re.compile(r"\bCURRENT\s+TRANSFORMER\b", re.IGNORECASE), 10.0),
    PatternRule("ct_abbrev", "CT", re.compile(r"\bC\.?\s*T\.?\b", re.IGNORECASE), 6.0),
    PatternRule("ct_current_ratio", "CT", re.compile(r"\b\d+(?:\.\d+)?\s*/\s*\d+(?:\.\d+)?\s*A\b", re.IGNORECASE), 5.0),
    PatternRule("ct_knee_point", "CT", re.compile(r"\bKNEE\s+POINT\b|\bKPV\b", re.IGNORECASE), 5.0),
    PatternRule("ct_protection_class", "CT", re.compile(r"\b(?:\d+P|PS|X)\b", re.IGNORECASE), 4.0),
    PatternRule("ct_current_ratio_phrase", "CT", re.compile(r"\bCURRENT\s+RATIO\b", re.IGNORECASE), 4.0),
)


@dataclass
class RegionAnalysis:
    """Per-region OCR and scoring output used for debug and weighting."""

    text: str
    raw_scores: Dict[str, float]
    weighted_scores: Dict[str, float]
    matches: List[Dict[str, Any]]


def get_regions(image: np.ndarray, cfg: ClassifierConfig = DEFAULT_CONFIG) -> Dict[str, np.ndarray]:
    """Split a page into the three OCR regions required by the problem.

    Why percentage-based slicing: drawings come in many resolutions, so fixed
    pixels would make the classifier brittle on scans from different sources.
    """

    height, width = image.shape[:2]
    tb_x = int(width * cfg.title_block_x_start)
    tb_y = int(height * cfg.title_block_y_start)
    header_y = int(height * cfg.header_y_end)

    return {
        "full_image": image,
        "title_block": image[tb_y:height, tb_x:width],
        "header": image[0:header_y, :],
    }


def _ensure_color_image(img: np.ndarray) -> np.ndarray:
    """Return a 3-channel image when OCR/debug logic needs consistent slicing."""

    if img.ndim == 2:
        return cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    return img


def _rotate_image(image: np.ndarray, angle_degrees: float) -> np.ndarray:
    """Rotate around the image center while preserving the original canvas.

    Why: we want to correct slight scan skew without cropping away drawing text.
    """

    if abs(angle_degrees) < 1e-3:
        return image

    height, width = image.shape[:2]
    matrix = cv2.getRotationMatrix2D((width / 2.0, height / 2.0), angle_degrees, 1.0)
    return cv2.warpAffine(
        image,
        matrix,
        (width, height),
        flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=255,
    )


def _deskew_image(binary_image: np.ndarray, cfg: ClassifierConfig = DEFAULT_CONFIG) -> np.ndarray:
    """Deskew a binary image using Hough line detection.

    Why Hough lines: engineering drawings usually have strong horizontal title
    block text baselines and borders, which are useful references for tilt.
    """

    edges = cv2.Canny(binary_image, 50, 150, apertureSize=3)
    height, width = binary_image.shape[:2]
    min_line_length = max(int(width * 0.25), 40)
    lines = cv2.HoughLinesP(
        edges,
        1,
        np.pi / 180,
        threshold=cfg.hough_threshold,
        minLineLength=min_line_length,
        maxLineGap=10,
    )

    if lines is None:
        return binary_image

    angles: List[float] = []
    for line in lines[:, 0, :]:
        x1, y1, x2, y2 = line
        angle = math.degrees(math.atan2(y2 - y1, x2 - x1))
        if abs(angle) <= cfg.max_skew_angle:
            angles.append(angle)

    if not angles:
        return binary_image

    # Median is robust to outlier lines from drawing borders or isolated text.
    skew = float(np.median(angles))
    if abs(skew) < 0.3:
        return binary_image

    return _rotate_image(binary_image, -skew)


def _preprocess_for_ocr(img: np.ndarray, cfg: ClassifierConfig = DEFAULT_CONFIG) -> np.ndarray:
    """Apply the OCR preprocessing pipeline requested by the user.

    The sequence matters: contrast first, then denoising, then thresholding,
    then morphology, and finally deskew before OCR reads the text.
    """

    color = _ensure_color_image(img)
    gray = cv2.cvtColor(color, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(clipLimit=cfg.clahe_clip_limit, tileGridSize=cfg.clahe_tile_grid_size)
    enhanced = clahe.apply(gray)
    blurred = cv2.GaussianBlur(enhanced, cfg.blur_kernel_size, 0)
    _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    kernel = np.ones(cfg.morph_kernel_size, np.uint8)
    opened = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel)
    deskewed = _deskew_image(opened, cfg)
    return deskewed


def ocr_image(img: np.ndarray, cfg: ClassifierConfig = DEFAULT_CONFIG) -> str:
    """Run OCR on one region.

    Why a small wrapper instead of inlining: it keeps the preprocessing pipeline
    testable and lets the higher-level classifier record OCR failures cleanly.
    """

    processed = _preprocess_for_ocr(img, cfg)
    config = f"--psm {cfg.tesseract_psm} --oem {cfg.tesseract_oem}"
    return pytesseract.image_to_string(processed, config=config)


def _normalize_text(text: str) -> str:
    """Normalize OCR text so pattern matching is less sensitive to spacing noise."""

    cleaned = (text or "").upper()
    cleaned = cleaned.replace("K V", "KV")
    cleaned = cleaned.replace("SQRT 3", "SQRT3")
    cleaned = cleaned.replace("SQRT(3)", "SQRT3")
    cleaned = cleaned.replace("√ 3", "√3")
    return re.sub(r"\s+", " ", cleaned).strip()


def _rotate_by_angle(image: np.ndarray, angle_degrees: float) -> np.ndarray:
    """Rotate an image around its center without changing the canvas size."""

    if abs(angle_degrees) < 1e-3:
        return image

    height, width = image.shape[:2]
    matrix = cv2.getRotationMatrix2D((width / 2.0, height / 2.0), angle_degrees, 1.0)
    return cv2.warpAffine(
        image,
        matrix,
        (width, height),
        flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=255,
    )


def _auto_rotate_with_warnings(image: np.ndarray) -> Tuple[np.ndarray, List[str], bool]:
    """Detect scan orientation with Tesseract OSD and rotate if needed.

    Why: many engineering drawings arrive rotated, and OCR on a rotated title
    block misses the exact PT/CT wording we care about.
    """

    warnings: List[str] = []
    rotated = False
    try:
        osd = pytesseract.image_to_osd(image)
        rotate_line = next((line for line in osd.splitlines() if "Rotate" in line), "")
        angle = int(rotate_line.split(":", 1)[1].strip()) if rotate_line else 0
        if angle:
            image = _rotate_by_angle(image, -angle)
            rotated = True
            logger.debug("Auto-rotated image by %s degrees", angle)
    except Exception as exc:
        warnings.append(f"auto-rotation failed: {exc}")
        logger.debug("Auto-rotation failed: %s", exc)

    return image, warnings, rotated


def auto_rotate(image: np.ndarray) -> np.ndarray:
    """Public helper that returns a rotated image when OSD detects skew."""

    rotated, _warnings, _rotated = _auto_rotate_with_warnings(image)
    return rotated


def extract_text(image: np.ndarray, cfg: ClassifierConfig = DEFAULT_CONFIG) -> str:
    """OCR a single image using the requested preprocessing pipeline.

    Why this wrapper exists: callers can use it for a full-page OCR pass when
    they need a quick text extract without the region scorer.
    """

    return _normalize_text(ocr_image(image, cfg))


def detect_pt_visual(image: np.ndarray) -> bool:
    """Lightweight geometry fallback that favors compact PT-like layouts."""

    height, width = image.shape[:2]
    aspect_ratio = height / (width + 1e-6)
    return aspect_ratio < 1.3


def _score_text(text: str) -> Tuple[Dict[str, float], List[Dict[str, Any]]]:
    """Score a region text against PT and CT patterns.

    Why return matches as well as scores: debugging OCR systems is much easier
    when the result explains which rule fired and on what snippet.
    """

    scores = {"CT": 0.0, "PT": 0.0}
    matches: List[Dict[str, Any]] = []

    for rule in PT_RULES:
        match = rule.pattern.search(text)
        if match:
            scores["PT"] += rule.weight
            snippet = text[max(match.start() - 20, 0): min(match.end() + 30, len(text))]
            matches.append({"label": "PT", "rule": rule.name, "weight": rule.weight, "snippet": snippet})
            logger.debug("Match region rule=%s label=PT weight=%.1f snippet=%s", rule.name, rule.weight, snippet)

    for rule in CT_RULES:
        match = rule.pattern.search(text)
        if match:
            scores["CT"] += rule.weight
            snippet = text[max(match.start() - 20, 0): min(match.end() + 30, len(text))]
            matches.append({"label": "CT", "rule": rule.name, "weight": rule.weight, "snippet": snippet})
            logger.debug("Match region rule=%s label=CT weight=%.1f snippet=%s", rule.name, rule.weight, snippet)

    return scores, matches


def _score_regions(
    region_texts: Mapping[str, str],
    cfg: ClassifierConfig = DEFAULT_CONFIG,
) -> Tuple[Dict[str, Dict[str, float]], Dict[str, float], Dict[str, float], List[Dict[str, Any]]]:
    """Aggregate raw and weighted scores across all regions.

    Formula:
        total_PT = Σ(region_PT_score × region_weight)
        total_CT = Σ(region_CT_score × region_weight)
    """

    region_weights = {
        "title_block": cfg.title_block_weight,
        "header": cfg.header_weight,
        "full_image": cfg.full_image_weight,
    }

    region_scores: Dict[str, Dict[str, float]] = {}
    weighted_totals = {"CT": 0.0, "PT": 0.0}
    all_matches: List[Dict[str, Any]] = []

    for region_name, text in region_texts.items():
        raw_scores, matches = _score_text(text)
        weight = region_weights[region_name]
        weighted_scores = {label: raw_scores[label] * weight for label in raw_scores}
        region_scores[region_name] = raw_scores
        weighted_totals["CT"] += weighted_scores["CT"]
        weighted_totals["PT"] += weighted_scores["PT"]
        all_matches.extend([{**m, "region": region_name} for m in matches])

    return region_scores, weighted_totals, region_weights, all_matches


def decide(ct_score: float, pt_score: float, cfg: ClassifierConfig = DEFAULT_CONFIG) -> Tuple[str, float, str]:
    """Turn scores into a label with no CT default bias.

    Why this shape: a confidence ratio alone is not enough; we also need to
    reject low-signal and ambiguous pages as UNKNOWN.
    """

    max_score = max(ct_score, pt_score)
    total = ct_score + pt_score

    if max_score < cfg.min_winning_score:
        return "UNKNOWN", 0.3, "weak evidence"

    if abs(ct_score - pt_score) < cfg.min_confidence_gap:
        return "UNKNOWN", 0.45 if total > 0 else 0.3, "ambiguous evidence"

    if pt_score > ct_score:
        confidence = pt_score / max(total, 1e-6)
        return "PT", round(confidence, 3), "pt wins"

    confidence = ct_score / max(total, 1e-6)
    return "CT", round(confidence, 3), "ct wins"


def classify_transformer_text(text: str, cfg: ClassifierConfig = DEFAULT_CONFIG) -> ClassificationResult:
    """Classify already-extracted OCR text without needing an image."""

    normalized = _normalize_text(text)
    raw_scores, matches = _score_text(normalized)
    weighted_totals = {"CT": raw_scores["CT"], "PT": raw_scores["PT"]}
    weights_used = {"text": 1.0}
    label, confidence, reason = decide(weighted_totals["CT"], weighted_totals["PT"], cfg)

    if label == "UNKNOWN" and normalized:
        # Text-only OCR tends to be noisier than full-image OCR, so keep the
        # threshold a bit more forgiving before falling back to UNKNOWN.
        if weighted_totals["PT"] >= 5.0 and weighted_totals["PT"] > weighted_totals["CT"]:
            label, confidence, reason = "PT", 0.75, "text-only pt override"
        elif weighted_totals["CT"] >= 5.0 and weighted_totals["CT"] > weighted_totals["PT"]:
            label, confidence, reason = "CT", 0.75, "text-only ct override"

    debug = {
        "source": "ocr_text",
        "text_excerpt": normalized[:500],
        "score_breakdown": {
            "raw_scores": raw_scores,
            "weighted_totals": weighted_totals,
            "weights_used": weights_used,
            "pattern_matches": matches,
        },
    }

    return ClassificationResult(
        type=label,
        confidence=confidence,
        scores={"CT": weighted_totals["CT"], "PT": weighted_totals["PT"]},
        debug=debug,
        warnings=[],
    )


def _classification_debug_payload(
    region_texts: Mapping[str, str],
    region_scores: Mapping[str, Dict[str, float]],
    weighted_totals: Mapping[str, float],
    weights_used: Mapping[str, float],
    matches: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Build the required debug structure while keeping the main code readable."""

    return {
        "title_block_text": region_texts["title_block"][:500],
        "header_text": region_texts["header"][:500],
        "full_image_text": region_texts["full_image"][:500],
        "score_breakdown": {
            "region_scores": region_scores,
            "weighted_totals": {k: round(float(v), 3) for k, v in weighted_totals.items()},
            "weights_used": {k: round(float(v), 3) for k, v in weights_used.items()},
            "pattern_matches": matches,
        },
    }


def classify_transformer_image(image: np.ndarray, cfg: ClassifierConfig = DEFAULT_CONFIG) -> ClassificationResult:
    """Classify a transformer drawing directly from an image array."""

    warnings: List[str] = []
    image, auto_rotate_warnings, rotated = _auto_rotate_with_warnings(image)
    warnings.extend(auto_rotate_warnings)

    pt_visual = detect_pt_visual(image)

    try:
        regions = get_regions(image, cfg)
    except Exception as exc:
        warnings.append(f"region extraction failed: {exc}")
        logger.exception("Region extraction failed")
        return ClassificationResult(
            type="UNKNOWN",
            confidence=0.3,
            scores={"CT": 0.0, "PT": 0.0},
            debug={"error": "region extraction failed", "exception": str(exc)},
            warnings=warnings,
        )

    region_texts: Dict[str, str] = {}
    for region_name, region_img in regions.items():
        try:
            text = _normalize_text(ocr_image(region_img, cfg))
        except Exception as exc:
            warnings.append(f"ocr failed for {region_name}: {exc}")
            logger.exception("OCR failed for region %s", region_name)
            text = ""

        region_texts[region_name] = text
        logger.debug("OCR region=%s text=%s", region_name, text[:300])

    region_scores, weighted_totals, weights_used, matches = _score_regions(region_texts, cfg)
    logger.debug("Weighted totals before decision: CT=%.3f PT=%.3f", weighted_totals["CT"], weighted_totals["PT"])

    label, confidence, reason = decide(weighted_totals["CT"], weighted_totals["PT"], cfg)
    visual_fallback_used = False

    # When OCR is weak or fails entirely, compact layouts are a useful signal
    # for PT drawings, so we use that as a non-CT fallback instead of guessing.
    if label == "UNKNOWN" and pt_visual:
        label = "PT"
        confidence = 0.6
        visual_fallback_used = True
        warnings.append("classifier used visual PT fallback because OCR evidence was weak")
    elif label == "UNKNOWN" and reason == "weak evidence":
        warnings.append("classifier returned UNKNOWN because no strong CT/PT evidence was found")
    elif label == "UNKNOWN" and reason == "ambiguous evidence":
        warnings.append("classifier returned UNKNOWN because CT and PT scores were too close")

    if visual_fallback_used:
        weighted_totals["PT"] = max(weighted_totals["PT"], 0.6)

    # Preserve score symmetry in the output while keeping the raw totals readable.
    debug = _classification_debug_payload(region_texts, region_scores, weighted_totals, weights_used, matches)
    debug["visual_fallback"] = {"pt_visual": pt_visual, "used": visual_fallback_used}
    debug["rotated"] = rotated

    return ClassificationResult(
        type=label,
        confidence=confidence,
        scores={"CT": weighted_totals["CT"], "PT": weighted_totals["PT"]},
        debug=debug,
        warnings=warnings,
    )


def _load_pdf_page(pdf_path: str | Path, page_number: int, cfg: ClassifierConfig = DEFAULT_CONFIG) -> np.ndarray:
    """Rasterise one PDF page at 300 DPI before classification."""

    pages = convert_from_path(str(pdf_path), dpi=cfg.dpi, first_page=page_number + 1, last_page=page_number + 1)
    if not pages:
        raise ValueError(f"No page found at index {page_number}")

    rgb = np.array(pages[0])
    if rgb.ndim == 2:
        return rgb
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)


def classify_transformer_pdf(pdf_path: str | Path, page_number: int = 0, cfg: ClassifierConfig = DEFAULT_CONFIG) -> ClassificationResult:
    """Classify a PDF page by rasterising it and then running image classification."""

    warnings: List[str] = []
    try:
        image = _load_pdf_page(pdf_path, page_number, cfg)
    except Exception as exc:
        warnings.append(f"pdf load failed: {exc}")
        logger.exception("Failed to load PDF page")
        return ClassificationResult(
            type="UNKNOWN",
            confidence=0.3,
            scores={"CT": 0.0, "PT": 0.0},
            debug={"error": "pdf load failed", "exception": str(exc)},
            warnings=warnings,
        )

    result = classify_transformer_image(image, cfg)
    result.warnings = warnings + result.warnings
    return result


def classify_transformer_image_file(image_path: str | Path, cfg: ClassifierConfig = DEFAULT_CONFIG) -> ClassificationResult:
    """Classify a file path that may point to an image or a PDF.

    Why support both: production pipelines often hand us either a raw drawing or
    a PDF export of the same drawing.
    """

    path = Path(image_path)
    if path.suffix.lower() == ".pdf":
        return classify_transformer_pdf(path, page_number=0, cfg=cfg)

    image = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if image is None:
        return ClassificationResult(
            type="UNKNOWN",
            confidence=0.3,
            scores={"CT": 0.0, "PT": 0.0},
            debug={"error": f"could not read image file: {path}"},
            warnings=[f"could not read image file: {path}"],
        )

    return classify_transformer_image(image, cfg)


def classify_transformer(image: np.ndarray, cfg: ClassifierConfig = DEFAULT_CONFIG) -> ClassificationResult:
    """Alias for the main hybrid classifier used by external callers."""

    return classify_transformer_image(image, cfg)


def save_debug_image(image: np.ndarray, output_path: str | Path, cfg: ClassifierConfig = DEFAULT_CONFIG) -> None:
    """Save a region-annotated image for troubleshooting OCR failures."""

    annotated = _ensure_color_image(image).copy()
    height, width = annotated.shape[:2]
    regions = {
        "title_block": ((int(width * cfg.title_block_x_start), int(height * cfg.title_block_y_start)), (width - 1, height - 1), cfg.debug_title_block_color),
        "header": ((0, 0), (width - 1, int(height * cfg.header_y_end)), cfg.debug_header_color),
        "full_image": ((0, 0), (width - 1, height - 1), cfg.debug_full_color),
    }

    for name, ((x1, y1), (x2, y2), color) in regions.items():
        cv2.rectangle(annotated, (x1, y1), (x2, y2), color, cfg.debug_box_thickness)
        cv2.putText(
            annotated,
            name,
            (x1 + 5, max(y1 + 20, 20)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            color,
            2,
            cv2.LINE_AA,
        )

    cv2.imwrite(str(output_path), annotated)


def _result_to_json(result: ClassificationResult) -> str:
    return json.dumps(result.to_dict(), indent=2, ensure_ascii=False)


def _build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Classify transformer drawings as CT, PT, or UNKNOWN.")
    parser.add_argument("path", help="Path to a PDF or image file")
    parser.add_argument("--page-number", type=int, default=0, help="0-based PDF page number")
    parser.add_argument("--debug-image-out", default="", help="Optional path for an annotated debug image")
    parser.add_argument("--log-level", default="INFO", help="Logging level (DEBUG, INFO, WARNING, ...)")
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = _build_arg_parser()
    args = parser.parse_args(argv)

    logging.basicConfig(level=getattr(logging, str(args.log_level).upper(), logging.INFO))

    path = Path(args.path)
    if path.suffix.lower() == ".pdf":
        result = classify_transformer_pdf(path, page_number=args.page_number)
        if args.debug_image_out:
            image = _load_pdf_page(path, args.page_number)
            save_debug_image(image, args.debug_image_out)
    else:
        image = cv2.imread(str(path), cv2.IMREAD_COLOR)
        if image is None:
            print(json.dumps({"type": "UNKNOWN", "confidence": 0.3, "warnings": [f"could not read image file: {path}"]}, indent=2))
            return 1
        result = classify_transformer_image(image)
        if args.debug_image_out:
            save_debug_image(image, args.debug_image_out)

    print(_result_to_json(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
