from __future__ import annotations

from pathlib import Path
import importlib

import cv2
import numpy as np

from .types import DrawingView, ParsedImage


class ImageParser:
    """Loads PNG/JPG/PDF engineering drawings and extracts likely projection views."""

    def load(self, input_path: str | Path) -> ParsedImage:
        path = Path(input_path)
        if not path.exists():
            raise FileNotFoundError(f"Input drawing not found: {path}")

        if path.suffix.lower() == ".pdf":
            pdf2image = importlib.import_module("pdf2image")
            convert_from_path = getattr(pdf2image, "convert_from_path")
            pages = convert_from_path(str(path), dpi=300, first_page=1, last_page=1)
            if not pages:
                raise ValueError("No pages found in PDF.")
            image = cv2.cvtColor(np.array(pages[0]), cv2.COLOR_RGB2BGR)
        else:
            image = cv2.imread(str(path), cv2.IMREAD_COLOR)
            if image is None:
                raise ValueError(f"Could not decode image: {path}")

        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        gray = cv2.GaussianBlur(gray, (3, 3), 0)

        # Robust binarization for scanned drawings.
        binary = cv2.adaptiveThreshold(
            gray,
            255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY_INV,
            35,
            8,
        )
        edges = cv2.Canny(binary, 50, 150)

        return ParsedImage(source_path=path, original=image, gray=gray, binary=binary, edges=edges)

    def detect_views(self, parsed: ParsedImage) -> list[DrawingView]:
        """
        Heuristic multi-view detection:
        - Finds large external contours
        - Keeps likely view frames
        - Maps left/middle/right as front/top/side
        """
        contours, _ = cv2.findContours(parsed.binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        h, w = parsed.binary.shape[:2]
        min_area = (h * w) * 0.02

        candidates: list[tuple[int, int, int, int]] = []
        for c in contours:
            x, y, cw, ch = cv2.boundingRect(c)
            area = cw * ch
            aspect = cw / max(ch, 1)
            if area < min_area:
                continue
            if aspect < 0.3 or aspect > 6.0:
                continue
            candidates.append((x, y, cw, ch))

        if len(candidates) < 3:
            # Fallback: split page into 3 vertical regions.
            step = w // 3
            candidates = [
                (0, 0, step, h),
                (step, 0, step, h),
                (2 * step, 0, w - 2 * step, h),
            ]

        candidates = sorted(candidates, key=lambda b: (b[0], b[1]))[:3]
        names = ["front", "top", "side"]

        views: list[DrawingView] = []
        for name, (x, y, cw, ch) in zip(names, candidates):
            crop = parsed.original[y : y + ch, x : x + cw]
            views.append(DrawingView(name=name, bbox=(x, y, cw, ch), image=crop))

        return views
