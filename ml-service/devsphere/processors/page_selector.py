from __future__ import annotations

import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import fitz  # PyMuPDF
from PIL import Image
import vision_ocr as pytesseract  # Google Vision primary, Tesseract fallback

DRAWING_VIEW_KEYS = ("SIDE VIEW", "FRONT VIEW", "TOP VIEW", "GENERAL ARRANGEMENT", "GA DRAWING")
TITLE_BLOCK_KEYS = ("TITLE", "DRAWING NO", "REV", "CUSTOMER", "PROJECT", "ELECTRICAL")
DIMENSION_PATTERN = re.compile(r"\b\d{2,5}\s*(?:mm|MM)\b")
REJECT_KEYS = ("TERMINAL BOX", "TERMINAL ARRANGEMENT", "BILL OF MATERIAL", "TABLE")


def _normalize(text: str) -> str:
    return (text or "").upper()


def score_page_text(text: str) -> Tuple[float, Dict[str, int], bool]:
    t = _normalize(text)
    view_hits = sum(1 for k in DRAWING_VIEW_KEYS if k in t)
    title_hits = sum(1 for k in TITLE_BLOCK_KEYS if k in t)
    dim_hits = len(DIMENSION_PATTERN.findall(t))
    reject_hits = sum(1 for k in REJECT_KEYS if k in t)

    table_like = bool("TABLE" in t and view_hits == 0)
    terminal_only = bool("TERMINAL" in t and view_hits == 0)
    reject = table_like or terminal_only

    score = (view_hits * 0.45) + (title_hits * 0.25) + (min(dim_hits, 20) * 0.02) - (reject_hits * 0.15)
    return score, {
        "view_hits": view_hits,
        "title_hits": title_hits,
        "dimension_hits": dim_hits,
        "reject_hits": reject_hits,
    }, reject


def select_pages_from_texts(page_texts: List[str], max_pages: int = 2) -> List[int]:
    scored: List[Tuple[int, float]] = []
    for idx, text in enumerate(page_texts, start=1):
        score, signals, reject = score_page_text(text)
        if reject:
            continue
        if signals["view_hits"] > 0 and signals["dimension_hits"] > 0:
            scored.append((idx, score))

    scored.sort(key=lambda x: x[1], reverse=True)
    return [idx for idx, _ in scored[:max_pages]]


def _ocr_page(page: fitz.Page) -> str:
    pix = page.get_pixmap(dpi=200, alpha=False)
    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
    return pytesseract.image_to_string(img) or ""


def select_ga_pages_from_pdf(pdf_path: str, max_pages: int = 2) -> List[int]:
    page_texts: List[str] = []
    with fitz.open(pdf_path) as doc:
        for page in doc:
            text = page.get_text("text") or ""
            if len(text.strip()) < 40:
                text = _ocr_page(page)
            page_texts.append(text)

    return select_pages_from_texts(page_texts, max_pages=max_pages)


def render_pdf_page_to_image(pdf_path: str, page_number: int, out_dir: str) -> str:
    out_path = Path(out_dir)
    out_path.mkdir(parents=True, exist_ok=True)

    with fitz.open(pdf_path) as doc:
        page = doc[page_number - 1]
        pix = page.get_pixmap(dpi=220, alpha=False)
        image_path = out_path / f"ga_page_{page_number}.png"
        pix.save(str(image_path))

    return str(image_path)
