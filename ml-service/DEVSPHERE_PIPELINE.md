# Devsphere Document Intelligence Pipeline

## What is implemented

A complete ingestion pipeline for transformer document intelligence:

- **Inputs**
  - Sanctioned drawing (**mandatory**)
  - GTP / technical spec (**optional**)
  - Purchase order (**optional**)
- **Page selection logic for PDF**
  - Picks GA pages using view/title/dimension signals
  - Rejects terminal-box/table-only/blank-like pages
- **Drawing extraction**
  - Transformer type (CT/PT)
  - Voltage kV
  - CT ratio / PT ratio
  - Accuracy class
  - Burden (VA)
  - Dimensions (mm)
- **GTP extraction**
  - Voltage, frequency, insulation level, short-circuit rating, accuracy class
- **Normalization**
  - Unified schema for UI + 3D model handoff
- **PO extraction**
  - PO number and BOM-like line items
- **Output**
  - `extracted_data`, `confidence_score`, `model_ready`
  - `highlight_regions` for extracted OCR areas
  - `correction_template` for user edits
- **Dataset persistence**
  - Appends JSONL records to `ml-service/outputs/devsphere_dataset.jsonl`

## Main files

- `devsphere_fastapi.py`
- `devsphere/services/ingestion_service.py`
- `devsphere/processors/page_selector.py`
- `devsphere/extractors/drawing_extractor.py`
- `devsphere/extractors/gtp_extractor.py`
- `devsphere/extractors/po_extractor.py`
- `devsphere/processors/normalizer.py`
- `tests/test_devsphere_pipeline.py`

## Run FastAPI backend

From `ml-service/`:

`/Users/jayvedrajkotkar/Downloads/advent-main/.venv/bin/python devsphere_fastapi.py`

Service starts on port `5010`.

## API endpoint

### POST `/ingest-documents`
Multipart form-data:
- `sanctioned_drawing` (required)
- `gtp_tech_spec` (optional)
- `purchase_order` (optional)

### Response

```json
{
  "extracted_data": {"type": "CT", "voltage_kv": 33, "ct_ratio": {"primary": [800,400,200], "secondary": 1}},
  "confidence_score": 0.92,
  "model_ready": true,
  "selected_pages": {"sanctioned_drawing": [3], "gtp": [], "po": []},
  "highlight_regions": [{"x": 10, "y": 20, "w": 100, "h": 20}],
  "correction_template": {"editable_fields": ["type", "voltage_kv", "ct_ratio"]}
}
```

## Test cases

Run:

`/Users/jayvedrajkotkar/Downloads/advent-main/.venv/bin/python -m pytest tests/test_devsphere_pipeline.py -q`

Covers:
1. CT GA drawing extraction (ratio parsing)
2. PT GA drawing extraction (type + ratio)
3. Drawing + GTP merge normalization
4. CT GA page-selection rule (Page 3 style)
5. PT GA page-selection rule (Page 16 style)
