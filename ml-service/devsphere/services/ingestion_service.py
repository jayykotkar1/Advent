from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Dict, Optional

from devsphere.extractors.drawing_extractor import extract_drawing_data
from devsphere.extractors.gtp_extractor import extract_gtp_data
from devsphere.extractors.po_extractor import extract_po_data
from devsphere.processors.normalizer import normalize_extracted_data
from devsphere.processors.page_selector import render_pdf_page_to_image, select_ga_pages_from_pdf


IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}


def _is_model_ready(data: Dict[str, object]) -> bool:
    t_type = data.get("type")
    if t_type == "CT":
        ratio = data.get("ct_ratio") or {}
        return bool(ratio.get("primary") and ratio.get("secondary"))
    if t_type == "PT":
        return bool(data.get("pt_ratio"))
    return False


def _confidence(drawing_conf: float, normalized: Dict[str, object], gtp_present: bool, po_present: bool) -> float:
    score = drawing_conf * 0.7
    if normalized.get("voltage_kv"):
        score += 0.08
    if normalized.get("cores"):
        score += 0.07
    if gtp_present:
        score += 0.08
    if po_present:
        score += 0.05
    return round(min(score, 0.99), 3)


def _save_dataset_record(out_dir: str, record: Dict[str, object]) -> None:
    Path(out_dir).mkdir(parents=True, exist_ok=True)
    p = Path(out_dir) / "devsphere_dataset.jsonl"
    with p.open("a", encoding="utf-8") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")


def ingest_documents(
    sanctioned_drawing_path: str,
    gtp_path: Optional[str] = None,
    po_path: Optional[str] = None,
    workspace_dir: str = ".",
) -> Dict[str, object]:
    if not sanctioned_drawing_path:
        raise ValueError("Sanctioned drawing is mandatory")

    selected_pages = {"sanctioned_drawing": [], "gtp": [], "po": []}
    sanction_ext = Path(sanctioned_drawing_path).suffix.lower()

    if sanction_ext == ".pdf":
        pages = select_ga_pages_from_pdf(sanctioned_drawing_path, max_pages=1)
        if not pages:
            raise ValueError("No valid GA drawing page found (requires views + title block + dimensions)")
        selected_pages["sanctioned_drawing"] = pages

        image_path = render_pdf_page_to_image(
            sanctioned_drawing_path,
            page_number=pages[0],
            out_dir=os.path.join(workspace_dir, "temp", "devsphere"),
        )
        drawing = extract_drawing_data(image_path)
    elif sanction_ext in IMAGE_EXT:
        drawing = extract_drawing_data(sanctioned_drawing_path)
    else:
        raise ValueError("Unsupported sanctioned drawing format. Use PDF or image.")

    gtp_data = extract_gtp_data(gtp_path) if gtp_path else {}
    po_data = extract_po_data(po_path) if po_path else {}

    normalized = normalize_extracted_data(drawing, gtp=gtp_data, po=po_data)
    confidence = _confidence(float(drawing.get("confidence", 0.4)), normalized, bool(gtp_path), bool(po_path))
    model_ready = _is_model_ready(normalized)

    correction_template = {
        "editable_fields": [
            "type",
            "voltage_kv",
            "frequency_hz",
            "ct_ratio",
            "pt_ratio",
            "cores",
            "dimensions_mm",
        ],
        "ui_rules": {
            "if_type_CT": {"hide": ["core_type"], "show": ["core_configuration"]},
            "if_type_POWER": {"show": ["core_type"]},
        },
    }

    result = {
        "extracted_data": normalized,
        "confidence_score": confidence,
        "model_ready": model_ready,
        "selected_pages": selected_pages,
        "highlight_regions": drawing.get("highlight_regions", []),
        "correction_template": correction_template,
    }

    _save_dataset_record(os.path.join(workspace_dir, "outputs"), result)
    return result
