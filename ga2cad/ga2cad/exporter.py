from __future__ import annotations

from pathlib import Path


class CADExporter:
    """Exports CAD model to STEP and STL when FreeCAD runtime is available."""

    def __init__(self) -> None:
        self._enabled = False
        self._part = None
        self._try_import()

    def _try_import(self) -> None:
        try:
            import Part  # type: ignore
            import Mesh  # type: ignore

            self._part = Part
            self._mesh = Mesh
            self._enabled = True
        except Exception:
            self._enabled = False

    def export(self, model_obj, output_dir: str | Path, base_name: str = "transformer_model") -> dict[str, str]:
        output_dir = Path(output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)

        step_path = output_dir / f"{base_name}.step"
        stl_path = output_dir / f"{base_name}.stl"

        if not self._enabled or model_obj is None:
            return {
                "step": "",
                "stl": "",
                "status": "FreeCAD exporter unavailable. Install FreeCAD Python modules to enable STEP/STL export.",
            }

        self._part.export([model_obj], str(step_path))
        mesh = self._mesh.Mesh(model_obj.Shape.tessellate(0.5))
        mesh.write(str(stl_path))

        return {"step": str(step_path), "stl": str(stl_path), "status": "ok"}
