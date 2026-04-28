from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .types import UnifiedGeometry


@dataclass(slots=True)
class CADBuildResult:
    success: bool
    model: Any
    message: str


class CADReconstructor:
    """Builds a parametric 3D model from unified geometry using FreeCAD API."""

    def __init__(self) -> None:
        self._freecad_loaded = False
        self._fcad = None
        self._part = None
        self._try_import_freecad()

    def _try_import_freecad(self) -> None:
        try:
            import FreeCAD as fcad  # type: ignore
            import Part  # type: ignore

            self._fcad = fcad
            self._part = Part
            self._freecad_loaded = True
        except Exception:
            self._freecad_loaded = False

    def reconstruct(self, geometry: UnifiedGeometry, output_dir: str | Path) -> CADBuildResult:
        output_dir = Path(output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)

        if not self._freecad_loaded:
            macro_path = output_dir / "generated_model.FCMacro"
            macro_path.write_text(self._build_macro_script(geometry), encoding="utf-8")
            return CADBuildResult(
                success=False,
                model=None,
                message=f"FreeCAD module not available. Generated macro script at {macro_path}",
            )

        d = geometry.dimensions
        width = float(d.get("width_mm", d.get("dim_1", 400.0)))
        height = float(d.get("height_mm", d.get("dim_2", 300.0)))
        depth = float(d.get("depth_mm", d.get("dim_3", 250.0)))

        doc = self._fcad.newDocument("GA_Reconstruction")
        base = self._part.makeBox(width, depth, height)
        shape = base

        cyl_features = [f for f in geometry.features if f.kind == "cylinder"]
        if cyl_features:
            radius = float(d.get("dia_1", 80.0)) / 2
            cylinder = self._part.makeCylinder(radius, height)
            shape = shape.fuse(cylinder)

        flange_features = [f for f in geometry.features if f.kind == "flange"]
        if flange_features:
            outer = float(d.get("dia_2", 140.0)) / 2
            inner = float(d.get("dia_3", 80.0)) / 2
            flange_outer = self._part.makeCylinder(outer, 20)
            flange_inner = self._part.makeCylinder(inner, 20)
            flange = flange_outer.cut(flange_inner)
            shape = shape.fuse(flange)

        obj = doc.addObject("Part::Feature", "Model")
        obj.Shape = shape
        doc.recompute()

        fcstd_path = output_dir / "model.FCStd"
        doc.saveAs(str(fcstd_path))

        return CADBuildResult(success=True, model=obj, message=f"FreeCAD model created: {fcstd_path}")

    def _build_macro_script(self, geometry: UnifiedGeometry) -> str:
        d = geometry.dimensions
        width = float(d.get("width_mm", d.get("dim_1", 400.0)))
        height = float(d.get("height_mm", d.get("dim_2", 300.0)))
        depth = float(d.get("depth_mm", d.get("dim_3", 250.0)))

        return f"""import FreeCAD as App
import Part

doc = App.newDocument('GA_Reconstruction')
shape = Part.makeBox({width}, {depth}, {height})
obj = doc.addObject('Part::Feature', 'Model')
obj.Shape = shape
doc.recompute()
doc.saveAs('model.FCStd')
print('Model generated')
"""
