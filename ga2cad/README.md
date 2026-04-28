# GA2CAD - 2D Engineering Drawing to Automated 3D CAD

Python project to convert uploaded 2D engineering GA drawings into 3D parametric CAD models.

## Implemented requirements

1. Input: PNG/JPG/PDF upload path supported
2. Front/Top/Side detection with OpenCV heuristics
3. Dimension/annotation OCR via Tesseract (+ EasyOCR fallback)
4. Geometry detection: rectangle, square, circle, cylinder, flange (heuristic)
5. Multi-view projection matching into unified geometry
6. 3D reconstruction using FreeCAD Python API (or macro fallback if FreeCAD is missing)
7. STEP and STL export when FreeCAD runtime is available
8. Modular architecture included:
   - [ga2cad/image_parser.py](ga2cad/image_parser.py)
   - [ga2cad/ocr_reader.py](ga2cad/ocr_reader.py)
   - [ga2cad/geometry_detector.py](ga2cad/geometry_detector.py)
   - [ga2cad/cad_reconstructor.py](ga2cad/cad_reconstructor.py)
   - [ga2cad/exporter.py](ga2cad/exporter.py)
9. MacBook Air M3 notes included below
10. Sample test pipeline included at [scripts/test_transformer_pipeline.py](scripts/test_transformer_pipeline.py)

## macOS (MacBook Air M3) setup

Use Apple Silicon native Python (3.10+ recommended):

1. Install system tools:
   - `brew install tesseract`
   - `brew install poppler`
2. (Optional for direct FreeCAD exports) install FreeCAD app and Python modules.
3. Create venv and install deps:
   - `python3 -m venv .venv`
   - `source .venv/bin/activate`
   - `pip install -r requirements.txt`
4. Install project in editable mode:
   - `pip install -e .`

## Run sample transformer GA pipeline

From this folder:

```bash
source .venv/bin/activate
python scripts/test_transformer_pipeline.py --input uploads/transformer_ga_sample.png --output output
```

For PDF input:

```bash
python scripts/test_transformer_pipeline.py --input uploads/transformer_ga_sample.pdf --output output
```

## Output

- `output/pipeline_result.json`
- `output/model.FCStd` (if FreeCAD module available)
- `output/transformer_model.step` and `output/transformer_model.stl` (if export runtime available)
- `output/generated_model.FCMacro` fallback if FreeCAD module is unavailable

## Notes

- OCR and shape detection are robust heuristics but still depend on drawing quality.
- For production-grade conversion, add explicit dimension-line parsing, view alignment constraints, and CAD feature templates per transformer family.
