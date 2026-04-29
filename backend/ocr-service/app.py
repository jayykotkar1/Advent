"""
Advent Engineer — OCR Microservice

Flask application that processes engineering drawing images
using Qwen2.5-VL vision-language model to extract structured
data in a single inference pass.
"""

import os
import time
import traceback

from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename

import config
from pipeline.vlm_engine import extract_drawing_data
from schemas.output_schema import build_output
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
#  Main Processing Endpoint                                            #
# ------------------------------------------------------------------ #

@app.route("/process", methods=["POST"])
def process_drawing():
    """
    Accepts a drawing image/PDF via multipart form upload,
    runs it through Qwen2.5-VL, and returns structured JSON.
    """
    start_time = time.time()

    # --- Validate upload ---
    if "file" not in request.files:
        return jsonify({"error": "No file provided. Use form field 'file'."}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    if not _allowed_file(file.filename):
        return jsonify({"error": f"Unsupported file type. Allowed: {ALLOWED_EXTENSIONS}"}), 400

    # --- Save to temp ---
    filename = secure_filename(file.filename)
    temp_path = os.path.join(config.TEMP_UPLOAD_DIR, filename)
    file.save(temp_path)

    try:
        print(f"\n{'='*60}")
        print(f"  Processing: {filename}")
        print(f"{'='*60}")

        # --- Handle PDF: convert to images, process first page ---
        image_path = temp_path
        temp_images = []

        if filename.lower().endswith(".pdf"):
            print("  [PDF] Converting to image...")
            temp_images = pdf_to_images(temp_path)
            if not temp_images:
                return jsonify({"error": "Failed to convert PDF to image"}), 422
            image_path = temp_images[0]
            print(f"  [PDF] ✓ Converted {len(temp_images)} page(s)")

        # --- Extract data using VLM ---
        vlm_data = extract_drawing_data(image_path)

        # --- Build normalized output ---
        result = build_output(vlm_data)

        elapsed = time.time() - start_time
        print(f"\n  ✅ Extraction complete in {elapsed:.2f}s")
        print(f"{'='*60}\n")

        return jsonify(result)

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": f"Processing failed: {str(e)}"}), 500

    finally:
        # Cleanup temp files
        if os.path.exists(temp_path):
            os.remove(temp_path)
        for img_path in temp_images:
            if os.path.exists(img_path):
                os.remove(img_path)


# ------------------------------------------------------------------ #
#  Entry Point                                                         #
# ------------------------------------------------------------------ #

if __name__ == "__main__":
    print(f"\n🔬 OCR Microservice starting on {config.HOST}:{config.PORT}")
    print(f"   Model: {config.VLM_MODEL_NAME}")
    print(f"   Mode:  HuggingFace Inference API (remote)\n")
    app.run(host=config.HOST, port=config.PORT, debug=config.DEBUG)
