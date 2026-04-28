from __future__ import annotations

import argparse
import json
from pathlib import Path

from ga2cad.pipeline import run_pipeline


def main() -> None:
    parser = argparse.ArgumentParser(description="Sample test pipeline for uploaded transformer GA drawing")
    parser.add_argument(
        "--input",
        default="uploads/transformer_ga_sample.png",
        help="Path to transformer GA image/PDF",
    )
    parser.add_argument("--output", default="output", help="Pipeline output directory")
    args = parser.parse_args()

    input_path = Path(args.input)
    if not input_path.exists():
        raise SystemExit(
            f"Input file not found: {input_path}. Put your uploaded transformer GA drawing there or pass --input."
        )

    result = run_pipeline(str(input_path), str(args.output))
    print("\n=== PIPELINE RESULT ===")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
