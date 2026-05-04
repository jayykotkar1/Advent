"""
Advent Engineer — OCR Microservice

Processes engineering drawing images via VLM to extract structured
CAD data for client-side 3D rendering.

Endpoints:
  POST /process  → Extract CAD JSON from drawing image
  GET  /health   → Service health check
"""

import os
import time
import traceback

from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename

import config
from pipeline.vlm_engine import extract_drawing_data
from pipeline.cad_enricher import enrich_for_cad
from utils.pdf_handler import pdf_to_images

# ------------------------------------------------------------------ #
#  Flask App Setup                                                     #
# ------------------------------------------------------------------ #

app = Flask(__name__)
CORS(app)

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "tiff", "tif", "bmp", "pdf"}


def _allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


# ------------------------------------------------------------------ #
#  Health Check                                                        #
# ------------------------------------------------------------------ #

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "ocr-microservice"})


# ------------------------------------------------------------------ #
#  POST /process — Full pipeline: image → CAD JSON                     #
# ------------------------------------------------------------------ #

@app.route("/process", methods=["POST"])
def process_drawing():
    """
    Accepts a drawing image/PDF, extracts CAD data via VLM,
    enriches it with engineering domain knowledge, and returns
    the structured JSON for client-side 3D rendering.
    """
    start_time = time.time()

    if "file" not in request.files:
        return jsonify({"error": "No file provided. Use form field 'file'."}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400
    if not _allowed_file(file.filename):
        return jsonify({"error": f"Unsupported file type. Allowed: {ALLOWED_EXTENSIONS}"}), 400

    filename = secure_filename(file.filename)
    temp_path = os.path.join(config.TEMP_UPLOAD_DIR, filename)
    file.save(temp_path)

    temp_images = []

    try:
        print(f"\n{'='*60}")
        print(f"  Processing: {filename}")
        print(f"{'='*60}")

        # Handle PDF → image
        image_path = temp_path

        if filename.lower().endswith(".pdf"):
            print("  [PDF] Converting to image...")
            temp_images = pdf_to_images(temp_path)
            if not temp_images:
                return jsonify({"error": "Failed to convert PDF to image"}), 422
            image_path = temp_images[0]
            print(f"  [PDF] ✓ Converted {len(temp_images)} page(s)")

        # Stage 1: VLM extraction
        vlm_data = extract_drawing_data(image_path)
        print("  [Stage 1] ✓ VLM extraction complete")

        # Stage 2: CAD enrichment
        cad_data = enrich_for_cad(vlm_data)
        comp_count = len(cad_data.get("components", []))
        eq_type = cad_data.get("assembly", {}).get("type", "unknown")
        print(f"  [Stage 2] ✓ CAD enrichment complete ({eq_type}, {comp_count} components)")

        elapsed = time.time() - start_time
        print(f"\n  ✅ Pipeline complete in {elapsed:.2f}s")
        print(f"{'='*60}\n")

        return jsonify(cad_data)

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": f"Processing failed: {str(e)}"}), 500

    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        for img_path in temp_images:
            if os.path.exists(img_path):
                os.remove(img_path)


# ------------------------------------------------------------------ #
#  Entry Point                                                         #
# ------------------------------------------------------------------ #

if __name__ == "__main__":
    print(f"\n🔬 OCR Microservice on {config.HOST}:{config.PORT}")
    print(f"   Model:    {config.VLM_MODEL_NAME}")
    print(f"   Provider: {config.HF_PROVIDER}")
    print(f"   Mode:     HuggingFace Inference API (remote)\n")
    app.run(host=config.HOST, port=config.PORT, debug=config.DEBUG)
