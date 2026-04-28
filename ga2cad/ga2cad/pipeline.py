from __future__ import annotations

import argparse
import json
from pathlib import Path

from .cad_reconstructor import CADReconstructor
from .exporter import CADExporter
from .geometry_detector import GeometryDetector
from .image_parser import ImageParser
from .ocr_reader import OCRReader


def run_pipeline(input_file: str, output_dir: str) -> dict:
    parser = ImageParser()
    ocr = OCRReader(use_easyocr_fallback=True)
    detector = GeometryDetector()
    reconstructor = CADReconstructor()
    exporter = CADExporter()

    parsed = parser.load(input_file)
    views = parser.detect_views(parsed)

    all_tokens = []
    for view in views:
        all_tokens.extend(ocr.extract_tokens(view.image))

    dimensions = ocr.extract_dimensions(all_tokens)
    features = detector.detect_shapes(views)
    unified = detector.unify_multiview(features, dimensions, all_tokens)

    build = reconstructor.reconstruct(unified, output_dir)
    exported = exporter.export(build.model, output_dir)

    response = {
        "input": str(input_file),
        "detected_views": [v.name for v in views],
        "ocr_token_count": len(all_tokens),
        "dimensions": unified.dimensions,
        "feature_count": len(unified.features),
        "reconstruction": build.message,
        "exports": exported,
    }

    result_path = Path(output_dir) / "pipeline_result.json"
    result_path.write_text(json.dumps(response, indent=2), encoding="utf-8")
    response["report"] = str(result_path)
    return response


def main() -> None:
    parser = argparse.ArgumentParser(description="Run GA drawing to 3D CAD reconstruction pipeline")
    parser.add_argument("--input", required=True, help="Path to uploaded drawing (PNG/JPG/PDF)")
    parser.add_argument("--output", default="output", help="Output directory")
    args = parser.parse_args()

    result = run_pipeline(args.input, args.output)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
