from __future__ import annotations

import re
from typing import Dict, List, Optional, Tuple

from PIL import Image
import vision_ocr as pytesseract  # Google Vision primary, Tesseract fallback

ACCURACY_PATTERN = re.compile(r"\b(?:\d+(?:\.\d+)?S?|\d+P\d+|PS)\b", re.IGNORECASE)
BURDEN_PATTERN = re.compile(r"\b(\d+(?:\.\d+)?)\s*VA\b", re.IGNORECASE)
KV_PATTERN = re.compile(r"\b(\d+(?:\.\d+)?)\s*kV\b", re.IGNORECASE)
MM_PATTERN = re.compile(r"\b(\d{2,5})\s*mm\b", re.IGNORECASE)


def _text_upper(text: str) -> str:
    return (text or "").upper()


def parse_transformer_type(text: str) -> Optional[str]:
    t = _text_upper(text)
    if "CURRENT TRANSFORMER" in t or re.search(r"\bCT\b", t):
        return "CT"
    if "POTENTIAL TRANSFORMER" in t or "VOLTAGE TRANSFORMER" in t or re.search(r"\bPT\b", t):
        return "PT"
    return None


def extract_voltage_kv(text: str) -> Optional[float]:
    values = [float(v) for v in KV_PATTERN.findall(text)]
    return max(values) if values else None


def extract_ct_ratio(text: str) -> Optional[Dict[str, object]]:
    t = text.replace(" ", "")

    multi = re.search(r"(\d+(?:-\d+)+)/(\d+(?:-\d+)*)A", t, re.IGNORECASE)
    if multi:
        primary = [int(x) for x in multi.group(1).split("-") if x.isdigit()]
        secondaries = [int(x) for x in multi.group(2).split("-") if x.isdigit()]
        secondary = secondaries[0] if secondaries else 1
        return {"primary": primary, "secondary": secondary}

    simple = re.search(r"(\d{2,5})/(\d{1,2})A", t, re.IGNORECASE)
    if simple:
        return {"primary": [int(simple.group(1))], "secondary": int(simple.group(2))}

    return None


def extract_pt_ratio(text: str) -> Optional[Dict[str, str]]:
    t = _text_upper(text)
    pattern = re.search(
        r"(\d+(?:\.\d+)?)\s*(KV|V)?\s*/\s*(?:√3|SQRT\(?3\)?)\s*(?:-|–|TO|:)\s*(\d+(?:\.\d+)?)\s*(KV|V)?\s*/\s*(?:√3|SQRT\(?3\)?)",
        t,
    )
    if pattern:
        p_val, p_unit, s_val, s_unit = pattern.group(1), (pattern.group(2) or "V"), pattern.group(3), (pattern.group(4) or "V")
        return {
            "primary": f"{p_val}{p_unit.lower()}/√3",
            "secondary": f"{s_val}{s_unit.lower()}/√3",
        }

    simple = re.search(r"(\d{2,6})\s*/\s*(\d{2,4})", t)
    if simple:
        return {
            "primary": f"{simple.group(1)}V",
            "secondary": f"{simple.group(2)}V",
        }

    return None


def extract_accuracy_classes(text: str) -> List[str]:
    classes = [c.upper() for c in ACCURACY_PATTERN.findall(text)]
    filtered = []
    for c in classes:
        if c in {"KV", "VA"}:
            continue
        filtered.append(c)
    return list(dict.fromkeys(filtered))


def extract_burdens(text: str) -> List[float]:
    return [float(v) for v in BURDEN_PATTERN.findall(text)]


def extract_dimensions(text: str) -> Dict[str, float]:
    dims = [float(v) for v in MM_PATTERN.findall(text)]
    result: Dict[str, float] = {}
    if not dims:
        return result

    t = _text_upper(text)
    h = re.search(r"(?:HEIGHT|HT)\s*[:=]?\s*(\d{2,5})\s*MM", t)
    w = re.search(r"(?:WIDTH|WD)\s*[:=]?\s*(\d{2,5})\s*MM", t)
    b = re.search(r"(?:BASE|DEPTH|DIA)\s*[:=]?\s*(\d{2,5})\s*MM", t)

    if h:
        result["height_mm"] = float(h.group(1))
    if w:
        result["width_mm"] = float(w.group(1))
    if b:
        result["base_mm"] = float(b.group(1))

    if not result:
        result["max_dimension_mm"] = max(dims)
        result["min_dimension_mm"] = min(dims)

    return result


def build_cores(accuracy_classes: List[str], burdens: List[float]) -> List[Dict[str, object]]:
    if not accuracy_classes:
        return []

    cores: List[Dict[str, object]] = []
    for idx, acc in enumerate(accuracy_classes):
        purpose = "Protection" if ("P" in acc or acc == "PS") else "Metering"
        burden = burdens[idx] if idx < len(burdens) else (burdens[0] if burdens else None)
        core = {"purpose": purpose, "accuracy_class": acc}
        if burden is not None:
            core["burden_va"] = burden
        cores.append(core)

    return cores


def compute_confidence(parsed: Dict[str, object]) -> float:
    score = 0.3
    if parsed.get("type"):
        score += 0.25
    if parsed.get("voltage_kv"):
        score += 0.1
    if parsed.get("ct_ratio") or parsed.get("pt_ratio"):
        score += 0.2
    if parsed.get("accuracy_classes"):
        score += 0.08
    if parsed.get("burdens"):
        score += 0.04
    if parsed.get("dimensions_mm"):
        score += 0.03
    return round(min(score, 0.99), 3)


def _extract_highlights(ocr_data: Dict[str, List[str]]) -> List[Dict[str, int]]:
    highlights: List[Dict[str, int]] = []
    n = len(ocr_data.get("text", []))
    for i in range(n):
        text = (ocr_data["text"][i] or "").strip()
        conf = float(ocr_data.get("conf", ["-1"])[i] or -1)
        if conf < 45:
            continue
        if re.search(r"(TRANSFORMER|KV|VA|\d+/\d+|FRONT|SIDE|TOP)", text, re.IGNORECASE):
            highlights.append({
                "x": int(ocr_data["left"][i]),
                "y": int(ocr_data["top"][i]),
                "w": int(ocr_data["width"][i]),
                "h": int(ocr_data["height"][i]),
            })
    return highlights[:80]


def extract_drawing_data_from_text(text: str) -> Dict[str, object]:
    t_type = parse_transformer_type(text)
    voltage_kv = extract_voltage_kv(text)
    ct_ratio = extract_ct_ratio(text)
    pt_ratio = extract_pt_ratio(text)
    accuracy = extract_accuracy_classes(text)
    burdens = extract_burdens(text)
    dimensions = extract_dimensions(text)

    parsed = {
        "type": t_type,
        "voltage_kv": voltage_kv,
        "ct_ratio": ct_ratio,
        "pt_ratio": pt_ratio,
        "accuracy_classes": accuracy,
        "burdens": burdens,
        "dimensions_mm": dimensions,
    }
    parsed["cores"] = build_cores(accuracy, burdens)
    parsed["confidence"] = compute_confidence(parsed)
    return parsed


def extract_drawing_data(image_path: str) -> Dict[str, object]:
    image = Image.open(image_path).convert("RGB")
    text = pytesseract.image_to_string(image) or ""
    ocr_data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)

    parsed = extract_drawing_data_from_text(text)
    parsed["raw_text"] = text
    parsed["highlight_regions"] = _extract_highlights(ocr_data)
    return parsed
