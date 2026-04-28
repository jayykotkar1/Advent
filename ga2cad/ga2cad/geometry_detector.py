from __future__ import annotations

import cv2
import numpy as np

from .types import DrawingView, OCRToken, ShapeFeature, UnifiedGeometry


class GeometryDetector:
    """Detects geometric primitives from multi-view drawing crops."""

    def detect_shapes(self, views: list[DrawingView]) -> list[ShapeFeature]:
        features: list[ShapeFeature] = []

        for view in views:
            gray = cv2.cvtColor(view.image, cv2.COLOR_BGR2GRAY)
            _, th = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
            contours, _ = cv2.findContours(th, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)

            for c in contours:
                area = cv2.contourArea(c)
                if area < 100:
                    continue

                peri = cv2.arcLength(c, True)
                approx = cv2.approxPolyDP(c, 0.02 * peri, True)
                x, y, w, h = cv2.boundingRect(approx)

                if len(approx) == 4:
                    aspect = w / max(h, 1)
                    kind = "rectangle"
                    if 0.9 < aspect < 1.1:
                        kind = "square"
                    features.append(
                        ShapeFeature(view=view.name, kind=kind, bbox=(x, y, w, h), params={"aspect": aspect})
                    )
                elif len(approx) > 8:
                    radius = (w + h) / 4
                    features.append(
                        ShapeFeature(view=view.name, kind="circle", bbox=(x, y, w, h), params={"radius_px": radius})
                    )

            # Additional circle sweep for cleaner circles.
            circles = cv2.HoughCircles(
                gray,
                cv2.HOUGH_GRADIENT,
                dp=1.2,
                minDist=30,
                param1=80,
                param2=20,
                minRadius=8,
                maxRadius=400,
            )
            if circles is not None:
                for c in np.round(circles[0]).astype(int):
                    cx, cy, r = int(c[0]), int(c[1]), int(c[2])
                    features.append(
                        ShapeFeature(
                            view=view.name,
                            kind="circle",
                            bbox=(cx - r, cy - r, 2 * r, 2 * r),
                            params={"radius_px": float(r)},
                        )
                    )

        return self._promote_mechanical_shapes(features)

    def _promote_mechanical_shapes(self, features: list[ShapeFeature]) -> list[ShapeFeature]:
        """
        Promote primitive sets to mechanical feature labels:
        - cylinder: circle in front/top + elongated rectangle in side
        - flange: large circle with concentric small circle
        """
        promoted = list(features)

        circles_by_view = {
            v: [f for f in features if f.view == v and f.kind == "circle"] for v in ("front", "top", "side")
        }
        rects_by_view = {
            v: [f for f in features if f.view == v and f.kind in {"rectangle", "square"}]
            for v in ("front", "top", "side")
        }

        if circles_by_view["front"] and rects_by_view["side"]:
            promoted.append(
                ShapeFeature(view="unified", kind="cylinder", bbox=(0, 0, 0, 0), params={"source": "heuristic"})
            )

        for view_name, cs in circles_by_view.items():
            if len(cs) >= 2:
                # Detect concentric-ish pair by bbox center distance.
                cs_sorted = sorted(cs, key=lambda f: f.params.get("radius_px", 0), reverse=True)
                big, small = cs_sorted[0], cs_sorted[1]
                bx, by, bw, bh = big.bbox
                sx, sy, sw, sh = small.bbox
                bcx, bcy = bx + bw / 2, by + bh / 2
                scx, scy = sx + sw / 2, sy + sh / 2
                if abs(bcx - scx) < 10 and abs(bcy - scy) < 10:
                    promoted.append(
                        ShapeFeature(
                            view=view_name,
                            kind="flange",
                            bbox=big.bbox,
                            params={
                                "outer_radius_px": big.params.get("radius_px", 0),
                                "inner_radius_px": small.params.get("radius_px", 0),
                            },
                        )
                    )

        return promoted

    def unify_multiview(
        self,
        features: list[ShapeFeature],
        dimensions: dict[str, float],
        annotations: list[OCRToken],
    ) -> UnifiedGeometry:
        """Match front/top/side projections into parametric fields."""
        params: dict[str, float] = {}
        params.update(dimensions)

        # Estimate primary envelope from largest rectangles.
        front_rects = [f for f in features if f.view == "front" and f.kind in {"rectangle", "square"}]
        side_rects = [f for f in features if f.view == "side" and f.kind in {"rectangle", "square"}]

        if front_rects:
            f = max(front_rects, key=lambda x: x.bbox[2] * x.bbox[3])
            params.setdefault("width_px", float(f.bbox[2]))
            params.setdefault("height_px", float(f.bbox[3]))

        if side_rects:
            s = max(side_rects, key=lambda x: x.bbox[2] * x.bbox[3])
            params.setdefault("depth_px", float(s.bbox[2]))

        # Convert pixel values to mm scale if linear dimensions found.
        linear_dims = [v for k, v in params.items() if k.startswith("dim_")]
        if linear_dims and "width_px" in params:
            scale_mm_per_px = max(linear_dims) / max(params["width_px"], 1.0)
            params["scale_mm_per_px"] = scale_mm_per_px
            for key in ("width_px", "height_px", "depth_px"):
                if key in params:
                    params[key.replace("_px", "_mm")] = round(params[key] * scale_mm_per_px, 3)

        return UnifiedGeometry(
            dimensions=params,
            features=features,
            metadata={
                "annotation_count": len(annotations),
                "feature_count": len(features),
            },
        )
