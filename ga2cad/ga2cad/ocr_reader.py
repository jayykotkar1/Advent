from __future__ import annotations

import os
import re
import importlib
from typing import Iterable

import cv2
import numpy as np

from .types import OCRToken

# ──────────────────────────────────────────────────────────────────────
# Google Cloud Vision setup
# ──────────────────────────────────────────────────────────────────────
_vision_client = None
_vision_available = False

try:
    from google.cloud import vision as _gvision

    if os.environ.get("GOOGLE_APPLICATION_CREDENTIALS") or os.environ.get("GOOGLE_CLOUD_PROJECT"):
        _vision_client = _gvision.ImageAnnotatorClient()
        _vision_available = True
except Exception:
    pass


class OCRReader:
    """OCR extractor using Google Vision (primary), Tesseract, or EasyOCR fallback."""

    def __init__(self, use_easyocr_fallback: bool = True) -> None:
        self.use_easyocr_fallback = use_easyocr_fallback
        self._easyocr_reader = None

    def _preprocess_for_ocr(self, image: np.ndarray) -> np.ndarray:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        denoised = cv2.bilateralFilter(gray, 5, 75, 75)
        return cv2.adaptiveThreshold(
            denoised,
            255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY,
            31,
            4,
        )

    # ── Google Cloud Vision ──────────────────────────────────────────

    def _extract_vision(self, image: np.ndarray) -> list[OCRToken]:
        """Use Google Cloud Vision DOCUMENT_TEXT_DETECTION for word-level tokens."""
        _, encoded = cv2.imencode('.png', image)
        content = encoded.tobytes()

        gv_image = _gvision.Image(content=content)
        response = _vision_client.document_text_detection(image=gv_image)

        if response.error and response.error.message:
            raise RuntimeError(f"Vision API error: {response.error.message}")

        tokens: list[OCRToken] = []
        annotation = response.full_text_annotation
        if not annotation:
            return tokens

        for page in annotation.pages:
            for block in page.blocks:
                for paragraph in block.paragraphs:
                    for word in paragraph.words:
                        word_text = ''.join(s.text for s in word.symbols)
                        word_text = word_text.strip()
                        if not word_text:
                            continue

                        # Build bounding box from vertices
                        verts = word.bounding_box.vertices if word.bounding_box else []
                        if verts and len(verts) >= 4:
                            xs = [v.x for v in verts]
                            ys = [v.y for v in verts]
                            x, y = min(xs), min(ys)
                            w, h = max(xs) - x, max(ys) - y
                        else:
                            x, y, w, h = 0, 0, 0, 0

                        conf = word.confidence if hasattr(word, 'confidence') else 0.95
                        tokens.append(OCRToken(
                            text=word_text,
                            confidence=float(conf) * 100.0,
                            bbox=(x, y, w, h),
                        ))

        return tokens

    # ── Tesseract ────────────────────────────────────────────────────

    def _extract_tesseract(self, image: np.ndarray) -> list[OCRToken]:
        pytesseract = importlib.import_module("pytesseract")
        proc = self._preprocess_for_ocr(image)
        data = pytesseract.image_to_data(proc, output_type=pytesseract.Output.DICT, config="--psm 6")

        tokens: list[OCRToken] = []
        for i, txt in enumerate(data.get("text", [])):
            txt = (txt or "").strip()
            if not txt:
                continue
            conf = float(data["conf"][i]) if data["conf"][i] != "-1" else 0.0
            x, y, w, h = data["left"][i], data["top"][i], data["width"][i], data["height"][i]
            tokens.append(OCRToken(text=txt, confidence=conf, bbox=(x, y, w, h)))
        return tokens

    # ── EasyOCR ──────────────────────────────────────────────────────

    def _extract_easyocr(self, image: np.ndarray) -> list[OCRToken]:
        if self._easyocr_reader is None:
            easyocr = importlib.import_module("easyocr")
            self._easyocr_reader = easyocr.Reader(["en"], gpu=False, verbose=False)

        result = self._easyocr_reader.readtext(image)
        tokens: list[OCRToken] = []
        for box, txt, conf in result:
            xs = [int(p[0]) for p in box]
            ys = [int(p[1]) for p in box]
            x, y = min(xs), min(ys)
            w, h = max(xs) - x, max(ys) - y
            tokens.append(OCRToken(text=txt.strip(), confidence=float(conf), bbox=(x, y, w, h)))
        return tokens

    # ── Public API ───────────────────────────────────────────────────

    def extract_tokens(self, image: np.ndarray) -> list[OCRToken]:
        """Extract OCR tokens. Priority: Google Vision → Tesseract → EasyOCR."""

        # 1) Google Cloud Vision (best quality for engineering drawings)
        if _vision_available and _vision_client is not None:
            try:
                tokens = self._extract_vision(image)
                if tokens:
                    return tokens
            except Exception:
                pass

        # 2) Tesseract
        try:
            tokens = self._extract_tesseract(image)
            if tokens:
                return tokens
        except Exception:
            pass

        # 3) EasyOCR fallback
        if self.use_easyocr_fallback:
            try:
                return self._extract_easyocr(image)
            except Exception:
                return []
        return []

    @staticmethod
    def extract_dimensions(tokens: Iterable[OCRToken]) -> dict[str, float]:
        """Parse common dimension patterns like 250, 250mm, Ø80, R25."""
        dims: dict[str, float] = {}
        counter = 1
        for t in tokens:
            txt = t.text.upper().replace(" ", "")

            dia = re.search(r"[ØO]([0-9]+(?:\.[0-9]+)?)", txt)
            if dia:
                dims[f"dia_{counter}"] = float(dia.group(1))
                counter += 1

            rad = re.search(r"R([0-9]+(?:\.[0-9]+)?)", txt)
            if rad:
                dims[f"radius_{counter}"] = float(rad.group(1))
                counter += 1

            lin = re.search(r"([0-9]+(?:\.[0-9]+)?)(?:MM)?$", txt)
            if lin:
                dims[f"dim_{counter}"] = float(lin.group(1))
                counter += 1

        return dims
