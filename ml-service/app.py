"""
Flask ML Service for Instrument Transformer Error Prediction
Supports CT (Current Transformer) and PT (Potential Transformer)
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import joblib
import os

app = Flask(__name__)
CORS(app)

# -----------------------------
# Model Paths
# -----------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")
SCALER_PATH = os.path.join(BASE_DIR, "scaler.pkl")
METADATA_PATH = os.path.join(BASE_DIR, "metadata.pkl")

# -----------------------------
# Load ML Artifacts
# -----------------------------
model = None
scaler = None
metadata = None

try:
    model = joblib.load(MODEL_PATH)
    scaler = joblib.load(SCALER_PATH)
    metadata = joblib.load(METADATA_PATH)
    print("✅ ML model loaded successfully")
except Exception as e:
    print("⚠️ Model not found, using deterministic mock predictions")
    print(e)

# -----------------------------
# Utility Functions
# -----------------------------
def compute_turns_ratio(primary, secondary):
    if secondary == 0:
        return 0
    return primary / secondary


def prepare_features(params, transformer_type):
    """
    Feature vector must match training order
    """
    if transformer_type == "CT":
        turns_ratio = compute_turns_ratio(
            params["primary_current"],
            params["secondary_current"]
        )

        return np.array([
            params["primary_current"],
            params["secondary_current"],
            params["burden"],
            params["accuracy_class"],
            params.get("frequency", 50),
            turns_ratio,
            params.get("core_material", 0)
        ]).reshape(1, -1)

    else:  # PT
        turns_ratio = compute_turns_ratio(
            params["primary_voltage"],
            params["secondary_voltage"]
        )

        return np.array([
            params["primary_voltage"],
            params["secondary_voltage"],
            params["burden"],
            params["accuracy_class"],
            params.get("frequency", 50),
            turns_ratio,
            params.get("insulation_type", 0)
        ]).reshape(1, -1)


def deterministic_mock_prediction(params, transformer_type):
    """
    Stable, explainable mock prediction
    """
    burden = params.get("burden", 10)
    accuracy = params.get("accuracy_class", 0.5)

    base_phase = 0.02 if transformer_type == "CT" else 0.015
    base_ratio = 0.05 if transformer_type == "CT" else 0.04

    phase_error = base_phase + (burden * 0.0005) + (accuracy * 0.01)
    ratio_error = base_ratio + (burden * 0.001) + (accuracy * 0.02)

    return {
        "phase_error": round(phase_error, 6),
        "ratio_error": round(ratio_error, 6),
        "model_used": False
    }


def validate_parameters(params, transformer_type):
    if transformer_type == "CT":
        required = ["primary_current", "secondary_current", "burden", "accuracy_class"]
    else:
        required = ["primary_voltage", "secondary_voltage", "burden", "accuracy_class"]

    missing = [p for p in required if p not in params]
    if missing:
        return False, f"Missing parameters: {missing}"

    return True, None

# -----------------------------
# Routes
# -----------------------------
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
        # ML Prediction
        # -----------------------------
        if model and scaler:
            features = prepare_features(params, transformer_type)
            features_scaled = scaler.transform(features)
            prediction = model.predict(features_scaled)[0]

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

                if model and scaler:
                    features = prepare_features(params, t_type)
                    features_scaled = scaler.transform(features)
                    pred = model.predict(features_scaled)[0]

                    output.append({
                        "index": idx,
                        "phase_error": round(float(pred[0]), 6),
                        "ratio_error": round(float(pred[1]), 6),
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


# -----------------------------
# Run Server
# -----------------------------
if __name__ == "__main__":
    PORT = int(os.environ.get("PORT", 5002))
    app.run(host="0.0.0.0", port=PORT, debug=True)
