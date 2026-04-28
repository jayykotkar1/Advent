from __future__ import annotations

from typing import Dict, List


def _ensure_cores(drawing: Dict[str, object], gtp: Dict[str, object]) -> List[Dict[str, object]]:
    cores = drawing.get("cores") or []
    if cores:
        return cores

    classes = (gtp or {}).get("accuracy_class") or []
    out = []
    for c in classes:
        purpose = "Protection" if ("P" in c or c == "PS") else "Metering"
        out.append({"purpose": purpose, "accuracy_class": c})
    return out


def normalize_extracted_data(drawing: Dict[str, object], gtp: Dict[str, object] | None = None, po: Dict[str, object] | None = None) -> Dict[str, object]:
    gtp = gtp or {}
    po = po or {}

    t_type = drawing.get("type") or "CT"

    normalized = {
        "type": t_type,
        "voltage_kv": drawing.get("voltage_kv") or gtp.get("voltage_kv"),
        "frequency_hz": gtp.get("frequency_hz") or 50,
        "phase": gtp.get("phase") or "Single",
        "cooling": gtp.get("cooling") or "Oil Cooled",
        "installation": gtp.get("installation") or "Outdoor",
        "cores": _ensure_cores(drawing, gtp),
        "dimensions_mm": drawing.get("dimensions_mm") or {},
        "insulation_level": gtp.get("insulation_level"),
        "short_circuit_rating": gtp.get("short_circuit_rating"),
        "boq_reference": {
            "source": "tender_technical_specs",
            "status": "ready" if gtp else "pending",
        },
        "bom_items": po.get("bom_items") or [],
    }

    if t_type == "CT":
        normalized["ct_ratio"] = drawing.get("ct_ratio")
    if t_type == "PT":
        normalized["pt_ratio"] = drawing.get("pt_ratio")

    return normalized
