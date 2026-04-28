from __future__ import annotations

import re
from pathlib import Path
from typing import Dict, List

import fitz
from PIL import Image
import vision_ocr as pytesseract  # Google Vision primary, Tesseract fallback


def _extract_text(path: str) -> str:
    ext = Path(path).suffix.lower()
    if ext in {".png", ".jpg", ".jpeg", ".webp", ".bmp"}:
        img = Image.open(path).convert("RGB")
        return pytesseract.image_to_string(img) or ""

    if ext == ".pdf":
        lines = []
        with fitz.open(path) as doc:
            for page in doc:
                text = page.get_text("text") or ""
                if len(text.strip()) < 40:
                    pix = page.get_pixmap(dpi=200, alpha=False)
                    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                    text = pytesseract.image_to_string(img) or ""
                lines.append(text)
        return "\n".join(lines)

    return Path(path).read_text(encoding="utf-8", errors="ignore")


def extract_po_data(path: str) -> Dict[str, object]:
    text = _extract_text(path)
    po_no = re.search(r"(?:PO\s*(?:NO|NUMBER)?\s*[:#-]?\s*)([A-Z0-9\-/]+)", text, re.IGNORECASE)

    bom_items: List[Dict[str, str]] = []
    for line in text.splitlines():
        m = re.search(r"\b(\d+(?:\.\d+)?)\s*(NOS|NO|EA|PCS|SETS?)\b\s*(.*)", line, re.IGNORECASE)
        if not m:
            continue
        qty, unit, desc = m.group(1), m.group(2).upper(), m.group(3).strip(" -:")
        if not desc:
            continue
        bom_items.append({"quantity": qty, "unit": unit, "description": desc})

    return {
        "po_number": po_no.group(1) if po_no else None,
        "bom_items": bom_items,
        "raw_text": text,
    }
