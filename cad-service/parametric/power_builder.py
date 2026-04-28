"""Builds a power transformer 3D model."""

import trimesh
import math
from typing import Dict

DEFAULTS = {
    "height_mm": 1400, "width_mm": 900, "depth_mm": 700,
    "bushing_height_mm": 450, "bushing_diameter_mm": 100,
    "hv_bushing_count": 3, "lv_bushing_count": 3,
    "conservator_diameter_mm": 150, "conservator_length_mm": 600,
    "radiator_count": 6, "base_thickness_mm": 40,
}


def build_power_model(dims: Dict, output_path: str) -> Dict:
    d = {**DEFAULTS, **{k: v for k, v in dims.items() if v is not None}}
    scene = trimesh.Scene()
    s = 0.001

    tank = trimesh.creation.box(extents=[d["width_mm"] * s, d["depth_mm"] * s, d["height_mm"] * s])
    tank.visual.face_colors = [70, 80, 90, 255]
    scene.add_geometry(tank, node_name="main_tank", transform=trimesh.transformations.translation_matrix([0, 0, d["height_mm"] * s / 2]))

    for i in range(d["hv_bushing_count"]):
        bush = trimesh.creation.cylinder(radius=d["bushing_diameter_mm"] / 2 * s, height=d["bushing_height_mm"] * s, sections=16)
        bush.visual.face_colors = [220, 215, 200, 255]
        x = (i - (d["hv_bushing_count"] - 1) / 2) * (d["width_mm"] / (d["hv_bushing_count"] + 1)) * s
        scene.add_geometry(
            bush,
            node_name=f"hv_bush_{i}",
            transform=trimesh.transformations.translation_matrix([x, -d["depth_mm"] * s * 0.2, d["height_mm"] * s + d["bushing_height_mm"] * s / 2]),
        )

    for i in range(d["lv_bushing_count"]):
        bush = trimesh.creation.cylinder(radius=d["bushing_diameter_mm"] * 0.6 / 2 * s, height=d["bushing_height_mm"] * 0.6 * s, sections=16)
        bush.visual.face_colors = [200, 200, 180, 255]
        x = (i - (d["lv_bushing_count"] - 1) / 2) * (d["width_mm"] / (d["lv_bushing_count"] + 1)) * s
        scene.add_geometry(
            bush,
            node_name=f"lv_bush_{i}",
            transform=trimesh.transformations.translation_matrix([x, d["depth_mm"] * s * 0.2, d["height_mm"] * s + d["bushing_height_mm"] * 0.3 * s]),
        )

    conservator = trimesh.creation.cylinder(radius=d["conservator_diameter_mm"] / 2 * s, height=d["conservator_length_mm"] * s, sections=20)
    conservator.apply_transform(trimesh.transformations.rotation_matrix(math.pi / 2, [0, 1, 0]))
    conservator.visual.face_colors = [90, 100, 110, 255]
    scene.add_geometry(conservator, node_name="conservator", transform=trimesh.transformations.translation_matrix([0, -d["depth_mm"] * s * 0.3, d["height_mm"] * s + d["conservator_diameter_mm"] * s]))

    for i in range(d["radiator_count"]):
        fin = trimesh.creation.box(extents=[0.008, d["depth_mm"] * 0.8 * s, d["height_mm"] * 0.7 * s])
        fin.visual.face_colors = [85, 90, 95, 200]
        x_sign = 1 if i < d["radiator_count"] / 2 else -1
        x_pos = x_sign * (d["width_mm"] / 2 + 15 + (i % max(int(d["radiator_count"] / 2), 1)) * 20) * s
        scene.add_geometry(fin, node_name=f"radiator_{i}", transform=trimesh.transformations.translation_matrix([x_pos, 0, d["height_mm"] * s * 0.5]))

    scene.export(output_path)
    return {"method": "trimesh", "dimensions_used": d}
