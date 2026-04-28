from __future__ import annotations

import re
from pathlib import Path
from typing import Dict, Optional

import fitz
from PIL import Image
import vision_ocr as pytesseract  # Google Vision primary, Tesseract fallback


def _extract_text(path: str) -> str:
    ext = Path(path).suffix.lower()
    if ext in {".png", ".jpg", ".jpeg", ".webp", ".bmp"}:
        img = Image.open(path).convert("RGB")
        return pytesseract.image_to_string(img) or ""

    if ext == ".pdf":
        chunks = []
        with fitz.open(path) as doc:
            for page in doc:
                text = page.get_text("text") or ""
                if len(text.strip()) < 30:
                    pix = page.get_pixmap(dpi=200, alpha=False)
                    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                    text = pytesseract.image_to_string(img) or ""
                chunks.append(text)
        return "\n".join(chunks)

    return Path(path).read_text(encoding="utf-8", errors="ignore")


def extract_gtp_data(path: str) -> Dict[str, object]:
    text = _extract_text(path)
    t = text.upper()

    voltage = re.search(r"(\d+(?:\.\d+)?)\s*KV", t)
    frequency = re.search(r"(\d+(?:\.\d+)?)\s*HZ", t)
    insulation = re.search(r"(BIL\s*[:=]?\s*\d+(?:\.\d+)?\s*KV|INSULATION\s+LEVEL\s*[:=]?\s*[A-Z0-9\-\s]+)", t)
    short_circuit = re.search(r"(SHORT\s*CIRCUIT\s*RATING\s*[:=]?\s*[A-Z0-9\-\s\.]+)", t)

    acc_matches = re.findall(r"\b(?:\d+(?:\.\d+)?S?|\d+P\d+|PS)\b", t)
    acc_matches = [a for a in acc_matches if a not in {"KV", "VA"}]

    phase = "Single" if "SINGLE" in t else ("Three" if "THREE" in t or "3-PHASE" in t else None)
    cooling = "Oil Cooled" if "OIL" in t else ("Dry Type" if "DRY" in t else None)
    installation = "Outdoor" if "OUTDOOR" in t else ("Indoor" if "INDOOR" in t else None)

    return {
        "voltage_kv": float(voltage.group(1)) if voltage else None,
        "frequency_hz": float(frequency.group(1)) if frequency else None,
        "insulation_level": insulation.group(1).strip() if insulation else None,
        "short_circuit_rating": short_circuit.group(1).strip() if short_circuit else None,
        "accuracy_class": list(dict.fromkeys(acc_matches)),
        "phase": phase,
        "cooling": cooling,
        "installation": installation,
        "raw_text": text,
    }
