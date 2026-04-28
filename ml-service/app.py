"""
Flask ML Service for Instrument Transformer Error Prediction
Supports CT (Current Transformer) and PT (Potential Transformer)
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import os
import subprocess
import shutil
import uuid
import sys
from pathlib import Path
from io import BytesIO

try:
    import numpy as np
except Exception:  # pragma: no cover - optional dependency
    np = None

try:
    import cv2
except Exception:  # pragma: no cover - optional dependency
    cv2 = None

try:
    from PIL import Image
except Exception:  # pragma: no cover - optional dependency
    Image = None

from imageValidationService import validate_transformer_image, prevalidate_electrical_equipment  # adjust import if module path differs
from model_service import TransformerImageClassifier
from featureExtractionService import extract_transformer_features
from devsphere.processors.pdf_segmentation import process_pdf, group_pages

# BUG FIX: false positive rejection
CONFIDENCE_THRESHOLD = 0.75
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

# BUG FIX: false positive rejection
def _error_response(message, status_code, detected_type=None):
    return jsonify({
        "success": False,
        "error": message,
        "detected_type": detected_type
    }), status_code

# BUG FIX: false positive rejection
def _validate_uploaded_image(file_storage):
    if not file_storage:
        return False, "No image file was uploaded. Please upload a JPG, PNG, or WEBP image.", 400

    filename = (file_storage.filename or "").lower()
    if not any(filename.endswith(ext) for ext in ALLOWED_EXTENSIONS):
        return False, "Invalid file type. Please upload a JPG, PNG, or WEBP image.", 400

    if file_storage.mimetype not in ALLOWED_MIME_TYPES:
        return False, "Invalid image MIME type. Please upload a JPG, PNG, or WEBP image.", 400

    file_storage.stream.seek(0, 2)
    size = file_storage.stream.tell()
    file_storage.stream.seek(0)
    if size > MAX_UPLOAD_BYTES:
        return False, "Image is too large. Maximum allowed size is 5MB.", 400

    return True, None, None

BASE_DIR = Path(__file__).resolve().parent
TEMP_DIR = BASE_DIR / "temp"
OUTPUTS_DIR = BASE_DIR / "outputs"

TEMP_DIR.mkdir(parents=True, exist_ok=True)
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

app = Flask(__name__, static_folder="outputs", static_url_path="/outputs")
CORS(app)

# Lazily initialize the image classifier only if the /predict route is used.
classifier = None

ALLOWED_MIME = {"image/jpeg", "image/png", "image/webp"}


def _safe_float(value, default=0.0):
    try:
        return float(value)
    except Exception:
        return float(default)


def _load_pickle_required(filename):
    target = BASE_DIR / filename
    print("Model path:", target)
    print("Model exists:", target.exists())
    if not target.exists():
        raise FileNotFoundError(f"Model file not found at {target}")
    try:
        return joblib.load(target)
    except Exception as exc:
        raise RuntimeError(f"Failed to load {filename}: {exc}")


def _load_pickle_optional(filename):
    target = BASE_DIR / filename
    if not target.exists():
        return None
    try:
        return joblib.load(target)
    except Exception as exc:
        print(f"⚠️ Failed to load optional artifact {filename}: {exc}")
        return None


try:
    model = _load_pickle_required("model.pkl")
    print("MODEL OBJECT:", model)
    print("MODEL TYPE:", type(model))
except Exception as exc:
    print("❌ MODEL LOAD FAILED:", exc)
    model = None

try:
    scaler = _load_pickle_required("scaler.pkl")
    print("SCALER OBJECT:", scaler)
    print("SCALER TYPE:", type(scaler))
except Exception as exc:
    print("❌ SCALER LOAD FAILED:", exc)
    scaler = None

metadata = _load_pickle_optional("metadata.pkl")

if model is None or scaler is None:
    print("🚨 WARNING: No model loaded. Predictions disabled.")


def validate_parameters(params, transformer_type):
    if transformer_type == "CT":
        required = ["primary_current", "secondary_current", "burden_va"]
    elif transformer_type == "PT":
        required = ["primary_voltage", "secondary_voltage", "burden_va"]
    else:
        return False, "Type must be CT or PT"

    missing = [k for k in required if params.get(k) is None]
    if missing:
        return False, f"Missing required parameters: {', '.join(missing)}"

    return True, None


def prepare_features(params, transformer_type):
    if transformer_type == "CT":
        values = [
            _safe_float(params.get("primary_current", 0)),
            _safe_float(params.get("secondary_current", 0)),
            _safe_float(params.get("burden_va", 0)),
            _safe_float(params.get("accuracy_class", 5)),
        ]
    else:
        values = [
            _safe_float(params.get("primary_voltage", 0)),
            _safe_float(params.get("secondary_voltage", 0)),
            _safe_float(params.get("burden_va", 0)),
            _safe_float(params.get("frequency_hz", 50)),
        ]

    if np is None:
        return [values]
    return np.array([values], dtype=float)


def deterministic_mock_prediction(params, transformer_type):
    if transformer_type == "CT":
        p = _safe_float(params.get("primary_current", 600))
        s = _safe_float(params.get("secondary_current", 5))
        burden = _safe_float(params.get("burden_va", 15))
        phase_error = round((burden / max(p, 1.0)) * 0.4 + (s / 5.0) * 0.002, 6)
        ratio_error = round((burden / max(p, 1.0)) * 0.9 + 0.01, 6)
    else:
        pv = _safe_float(params.get("primary_voltage", 11000))
        sv = _safe_float(params.get("secondary_voltage", 110))
        burden = _safe_float(params.get("burden_va", 25))
        ratio = pv / max(sv, 1.0)
        phase_error = round((burden / max(ratio, 1.0)) * 0.02 + 0.001, 6)
        ratio_error = round((burden / max(ratio, 1.0)) * 0.06 + 0.02, 6)

    return {
        "phase_error": phase_error,
        "ratio_error": ratio_error,
        "model_used": False,
        "mock": True,
    }


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "model_loaded": model is not None
    })


@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "Invalid JSON"}), 400

        transformer_type = data.get("type", "").upper()
        params = data.get("parameters", {})

        if transformer_type not in ["CT", "PT"]:
            return jsonify({"error": "Type must be CT or PT"}), 400

        valid, error = validate_parameters(params, transformer_type)
        if not valid:
            return jsonify({"error": error}), 400

        # -----------------------------
        # ML Prediction with safe fallback
        # -----------------------------
        features = prepare_features(params, transformer_type)
        print("INPUT DATA:", data)
        print("FEATURE VECTOR:", features)

        if model is not None and scaler is not None:
            features_scaled = scaler.transform(features)
            pred = model.predict(features_scaled)
            print("RAW MODEL OUTPUT:", pred)

            prediction = pred[0]
            result = {
                "phase_error": round(float(prediction[0]), 6),
                "ratio_error": round(float(prediction[1]), 6),
                "model_used": True
            }
        else:
            result = deterministic_mock_prediction(params, transformer_type)

        # Confidence bands (industry-style)
        result["confidence"] = {
            "phase_error": {
                "lower": round(result["phase_error"] - 0.01, 6),
                "upper": round(result["phase_error"] + 0.01, 6)
            },
            "ratio_error": {
                "lower": round(result["ratio_error"] - 0.03, 6),
                "upper": round(result["ratio_error"] + 0.03, 6)
            }
        }

        return jsonify({
            "success": True,
            "prediction": result
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/parse-image", methods=["POST"])
def parse_image():
    try:
        if "image" not in request.files:
            return jsonify({"success": False, "error": "Missing image file"}), 400

        image_file = request.files["image"]

        if not image_file or not image_file.filename:
            return jsonify({"success": False, "error": "Empty image file"}), 400

        if not image_file.mimetype.startswith("image/"):
            return jsonify({"success": False, "error": "Unsupported file type"}), 400

        image_bytes = image_file.read()

        if cv2 is not None and np is not None:
            np_buffer = np.frombuffer(image_bytes, np.uint8)
            image_input = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
            if image_input is None:
                return jsonify({"success": False, "error": "Unable to decode image"}), 400
        elif Image is not None:
            try:
                image_input = Image.open(BytesIO(image_bytes)).convert("RGB")
            except Exception:
                return jsonify({"success": False, "error": "Unable to decode image"}), 400
        else:
            return jsonify({"success": False, "error": "Image decoding dependencies are unavailable"}), 500

        validation = validate_transformer_image(image_input)
        mode = validation.get("mode", "photo")

        print("OCR TEXT:", validation.get("ocr_text_excerpt", ""))
        print("CLIP SCORE:", validation.get("clip_positive_score", validation.get("confidence", 0.0)))
        print("VALIDATION MODE:", mode)
        print("VALIDATION REASON:", validation.get("decision_reason", "unknown"))

        features = extract_transformer_features(
            image_input,
            mode=mode,
            ocr_text=validation.get("ocr_text", ""),
        )

        feature_confidence = float(features.get("confidence", 0.0))
        validation_confidence = float(validation.get("confidence", 0.0))
        combined_confidence = round(max(validation_confidence, feature_confidence * 0.95), 4)

        return jsonify({
            "success": True,
            "is_valid": bool(validation.get("is_valid", False)),
            "mode": mode,
            "confidence": combined_confidence,
            "data": {
                **features,
                "mode": mode,
                "confidence": round(max(feature_confidence, combined_confidence * 0.9), 4),
            },
            "validation": validation,
            "features": features,
            "debug": {
                "mode": mode,
                "type": features.get("type", "PT"),
                "confidence": combined_confidence,
                "ocr_detected": bool(validation.get("ocr_detected", False)),
                "clip_pass": bool(validation.get("clip_pass", False)),
                "structure_pass": bool(validation.get("structure_pass", False)),
                "decision_reason": validation.get("decision_reason", "unknown"),
            }
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route('/generate-3d', methods=['POST'])
def generate_3d():
    input_path = None
    try:
        # rembg (used inside TripoSR) requires onnxruntime. Fail fast with a clear message
        # so the frontend doesn't just see "500 Internal Server Error".
        try:
            __import__("onnxruntime")
        except ModuleNotFoundError as e:
            return jsonify({
                "success": False,
                "error": "Missing dependency: onnxruntime",
                "details": "Install it in the same environment as ml-service (e.g. `pip install onnxruntime`).",
            }), 500

        file = request.files.get('image')
        if not file:
            return jsonify({"success": False, "error": "Missing image file (form-data key: image)"}), 400

        if not file.mimetype.startswith("image/"):
            return jsonify({"success": False, "error": "Unsupported file type. Use image files only."}), 400

        run_id = uuid.uuid4().hex[:10]
        input_path = TEMP_DIR / f"input_{run_id}.png"
        file.save(str(input_path))

        output_filename = f"model_{run_id}.glb"
        output_path = OUTPUTS_DIR / output_filename
        run_output_dir = OUTPUTS_DIR / f"triposr_{run_id}"
        run_output_dir.mkdir(parents=True, exist_ok=True)
        candidate_scripts = [
            BASE_DIR / "run.py",
            BASE_DIR / "TripoSR" / "run.py",
            BASE_DIR / "TripoSR" / "TripoSR" / "run.py",
        ]
        run_script = next((p for p in candidate_scripts if p.exists()), None)

        if run_script is None:
            return jsonify({
                "success": False,
                "error": "run.py not found in ml-service. Install/configure TripoSR first.",
                "searched_paths": [str(p) for p in candidate_scripts],
            }), 500

        # TripoSR command execution
        cmd = [
            os.environ.get("PYTHON_EXECUTABLE", sys.executable),
            str(run_script),
            str(input_path),
            "--output-dir",
            str(run_output_dir),
            "--model-save-format",
            "glb",
        ]

        result = subprocess.run(
            cmd,
            cwd=str(run_script.parent),
            capture_output=True,
            text=True,
            timeout=300,
        )

        if result.returncode != 0:
            return jsonify({
                "success": False,
                "error": "3D generation failed",
                "details": (result.stderr or result.stdout or "Unknown error").strip(),
            }), 500

        # TripoSR writes mesh files under output-dir/<index>/mesh.glb
        if not output_path.exists():
            candidate_paths = [
                run_output_dir / "0" / "mesh.glb",
                run_output_dir / "mesh.glb",
                run_output_dir / "0" / "mesh.obj",
                run_output_dir / "mesh.obj",
            ]
            found = next((p for p in candidate_paths if p.exists()), None)
            if found is not None:
                if found.suffix.lower() == ".obj":
                    return jsonify({
                        "success": False,
                        "error": "TripoSR generated OBJ, not GLB. Install GLB-capable dependencies or convert OBJ to GLB.",
                        "details": str(found),
                    }), 500
                shutil.move(str(found), str(output_path))

        if not output_path.exists():
            return jsonify({
                "success": False,
                "error": "Generation command completed but no GLB model was produced",
                "details": result.stderr or result.stdout,
            }), 500

        return jsonify({
            "success": True,
            "model_url": f"/outputs/{output_filename}",
            "filename": output_filename,
        })
    except subprocess.TimeoutExpired:
        return jsonify({"success": False, "error": "3D generation timed out"}), 504
    except Exception as ex:
        return jsonify({"success": False, "error": str(ex)}), 500
    finally:
        if input_path and input_path.exists():
            try:
                input_path.unlink()
            except Exception:
                pass


@app.route("/predict/batch", methods=["POST"])
def predict_batch():
    try:
        data = request.get_json()
        if not data or "predictions" not in data:
            return jsonify({"error": "Missing predictions array"}), 400

        output = []

        for idx, item in enumerate(data["predictions"]):
            try:
                t_type = item.get("type", "").upper()
                params = item.get("parameters", {})

                valid, err = validate_parameters(params, t_type)
                if not valid:
                    raise ValueError(err)

                features = prepare_features(params, t_type)
                print("INPUT DATA:", item)
                print("FEATURE VECTOR:", features)

                if model is not None and scaler is not None:
                    features_scaled = scaler.transform(features)
                    pred = model.predict(features_scaled)
                    print("RAW MODEL OUTPUT:", pred)

                    prediction = pred[0]
                    output.append({
                        "index": idx,
                        "phase_error": round(float(prediction[0]), 6),
                        "ratio_error": round(float(prediction[1]), 6),
                        "model_used": True
                    })
                else:
                    mock = deterministic_mock_prediction(params, t_type)
                    mock["index"] = idx
                    output.append(mock)

            except Exception as ex:
                output.append({
                    "index": idx,
                    "error": str(ex)
                })

        return jsonify({
            "success": True,
            "results": output
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/metadata", methods=["GET"])
def get_metadata():
    if not metadata:
        return jsonify({"error": "Metadata unavailable"}), 404

    return jsonify({
        "success": True,
        "metadata": metadata
    })


@app.route("/predict", methods=["POST"])
def predict_image():
    # 6) Accept image upload
    file = request.files.get("image")
    if not file:
        return jsonify({"error": "Image file is required (form-data key: image)."}), 400

    global classifier
    if classifier is None:
        classifier = TransformerImageClassifier(model_path="model.pth")

    if file.mimetype not in ALLOWED_MIME:
        return jsonify({"error": "Invalid image type. Use jpg/png/webp."}), 400

    try:
        image_bytes = file.read()
        # 5) Prediction from uploaded file
        result = classifier.predict_from_bytes(image_bytes)

        # 6) JSON response
        return jsonify({
            "prediction": result["prediction"],
            "confidence": result["confidence"],  # optional
            "source": result.get("source", "model_or_fallback"),
            "ocr_text": result.get("ocr_text", ""),
        }), 200
    except Exception as ex:
        return jsonify({"error": f"Prediction failed: {str(ex)}"}), 500


# ─── NEW ROUTES: Drawing Analysis / Classification ─────────────────────────

@app.route("/analyze-drawing", methods=["POST"])
def analyze_drawing():
    import tempfile
    from drawing_analysis.view_detector import detect_views_and_components
    from drawing_analysis.dimension_extractor import extract_dimensions

    if "image" not in request.files:
        return jsonify({"error": "Provide 'image' file field"}), 400

    file = request.files["image"]
    ocr_text = request.form.get("ocr_text", "")
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
        file.save(tmp.name)
        tmp_path = tmp.name
    try:
        detection = detect_views_and_components(tmp_path)
        dimensions = extract_dimensions(ocr_text)
        return jsonify({
            "views": detection.get("views", []),
            "components": detection.get("components", []),
            "detection_method": detection.get("method", "unknown"),
            "dimensions": dimensions
        })
    finally:
        os.unlink(tmp_path)


@app.route("/extract-dimensions", methods=["POST"])
def extract_dimensions_route():
    from drawing_analysis.dimension_extractor import extract_dimensions

    body = request.get_json()
    if not body:
        return jsonify({"error": "JSON body required"}), 400
    return jsonify(extract_dimensions(ocr_text=body.get("ocr_text", ""), tables=body.get("tables", [])))


@app.route("/auto-classify", methods=["POST"])
def auto_classify():
    import tempfile
    from transformer_classifier import classify_transformer_image_file, classify_transformer_text

    if "image" not in request.files:
        return jsonify({"error": "Provide 'image' file field"}), 400

    file = request.files["image"]
    ocr_text = request.form.get("ocr_text", "")

    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
        file.save(tmp.name)
        tmp_path = tmp.name
    try:
        # Use the new hybrid classifier with multi-region OCR, auto-rotation, and visual fallback
        result = classify_transformer_image_file(tmp_path)

        text_result = None
        normalized_ocr = (ocr_text or "").strip()
        if normalized_ocr:
            text_result = classify_transformer_text(normalized_ocr)

        if text_result and text_result.type != "UNKNOWN":
            if result.type == "UNKNOWN" or text_result.confidence >= result.confidence or result.confidence < 0.7:
                result = text_result
                result.warnings = ["ocr_text override used because text evidence was stronger"] + (result.warnings or [])
        
        # Log the classification result for debugging
        print(f"\n🔍 CLASSIFIER OUTPUT:")
        print(f"   Type: {result.type}")
        print(f"   Confidence: {result.confidence}")
        print(f"   Scores: {result.scores}")
        if text_result:
            print(f"   OCR text type: {text_result.type}")
            print(f"   OCR text confidence: {text_result.confidence}")
        print(f"   Debug regions: {list(result.debug.get('regions_ocr', {}).keys())}")
        if result.debug.get('regions_ocr'):
            for region, text in result.debug['regions_ocr'].items():
                print(f"   {region} OCR: {text[:100]}")
        
        classification = {
            "type": result.type,
            "fill_type": result.type,
            "confidence": result.confidence,
            "scores": result.scores,
            "debug": result.debug,
            "warnings": result.warnings,
        }

        return jsonify({
            "success": True,
            "detected_type": result.type,
            "confidence": result.confidence,
            "reason": getattr(result, 'reason', None) or result.debug.get('reason', ''),
            "scores": result.scores,
            "debug": result.debug,
            "classification": classification
        })
    except Exception as ex:
        print(f"❌ Classifier error: {ex}")
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(ex), "detected_type": None}), 500
    finally:
        os.unlink(tmp_path)


@app.route("/segment-pdf", methods=["POST"])
def segment_pdf():
    import tempfile

    if "pdf" not in request.files:
        return jsonify({"error": "Provide 'pdf' file field"}), 400

    file = request.files["pdf"]
    filename = (file.filename or "").lower()
    if not filename.endswith(".pdf"):
        return jsonify({"error": "Only PDF files are supported"}), 400

    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        file.save(tmp.name)
        tmp_path = tmp.name

    try:
        page_results = process_pdf(tmp_path)
        sections = group_pages(page_results)
        return jsonify({
            "success": True,
            "pages": page_results,
            "sections": sections,
        })
    except Exception as ex:
        return jsonify({"success": False, "error": f"PDF segmentation failed: {ex}"}), 500
    finally:
        os.unlink(tmp_path)


# -----------------------------
# Run Server
# -----------------------------
if __name__ == "__main__":
    PORT = int(os.environ.get("PORT", 5002))
    app.run(host="0.0.0.0", port=PORT, debug=True)
