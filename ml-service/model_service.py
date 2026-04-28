import os
import tempfile

import torch
import torchvision.models as models
import torch.nn as nn
from PIL import Image
from torchvision import transforms
import vision_ocr as pytesseract  # Google Vision primary, Tesseract fallback

CLASS_NAMES = ["no_transformer", "power", "current", "potential"]


def load_model(model_path):
    print("Model path:", model_path)
    print("Model exists:", os.path.exists(model_path))

    if not os.path.exists(model_path):
        print("⚠️ Model not available, using rule-based fallback")
        return None

    try:
        model = models.mobilenet_v2(weights=None)
        model.classifier[1] = nn.Linear(model.last_channel, 4)
        state_dict = torch.load(model_path, map_location="cpu", weights_only=False)
        model.load_state_dict(state_dict)
        print("✅ Model loaded successfully")
        print("MODEL OBJECT:", model)
        print("MODEL TYPE:", type(model))
        return model
    except Exception as exc:
        print(f"⚠️ Model not available, using rule-based fallback: {exc}")
        return None


def _ocr_text_from_image(image) -> str:
    try:
        return pytesseract.image_to_string(image or "")
    except Exception as exc:
        print("⚠️ OCR failed:", exc)
        return ""


def _rule_based_prediction(ocr_text: str) -> dict:
    normalized = (ocr_text or "").upper()
    if "√3" in normalized or "POTENTIAL TRANSFORMER" in normalized or "VOLTAGE TRANSFORMER" in normalized or " PT " in f" {normalized} ":
        return {"prediction": "potential", "confidence": 0.78, "source": "rule_based_ocr"}
    if "CURRENT TRANSFORMER" in normalized or " CURRENT " in f" {normalized} " or " CT " in f" {normalized} ":
        return {"prediction": "current", "confidence": 0.78, "source": "rule_based_ocr"}
    if "POWER TRANSFORMER" in normalized or "KVA" in normalized:
        return {"prediction": "power", "confidence": 0.72, "source": "rule_based_ocr"}
    return {"prediction": "no_transformer", "confidence": 0.35, "source": "rule_based_ocr"}

class TransformerImageClassifier:
    def __init__(self, model_path="model.pkl"):
        self.device = torch.device("mps" if torch.backends.mps.is_available() else "cpu")

        self.model = load_model(model_path)
        if self.model is not None:
            self.model.to(self.device)
            self.model.eval()
        else:
            print("🚨 WARNING: No model loaded. Using OCR/rule-based fallback.")

        self.transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor()
        ])

    def predict(self, image_path):
        if not image_path:
            return {"prediction": "no_transformer", "confidence": 0.0, "error": "Invalid image"}

        image = Image.open(image_path).convert("RGB")
        print("Image received")
        print("Image shape:", getattr(image, "size", "None"))

        ocr_text = _ocr_text_from_image(image)
        print("OCR TEXT:", ocr_text[:200])

        if ocr_text.strip():
            rule_based = _rule_based_prediction(ocr_text)
            if rule_based["prediction"] != "no_transformer":
                return {
                    "prediction": rule_based["prediction"],
                    "confidence": rule_based["confidence"],
                    "source": rule_based["source"],
                    "ocr_text": ocr_text[:500],
                }

        if self.model is None:
            fallback = _rule_based_prediction(ocr_text)
            return {
                "prediction": fallback["prediction"],
                "confidence": fallback["confidence"],
                "source": fallback["source"],
                "ocr_text": ocr_text[:500],
            }

        image_tensor = self.transform(image).unsqueeze(0).to(self.device)

        with torch.no_grad():
            output = self.model(image_tensor)
            probs = torch.softmax(output, dim=1)
            pred = torch.argmax(probs, dim=1).item()

        print("INPUT DATA:", image_path)
        print("RAW MODEL OUTPUT:", output.detach().cpu().numpy().tolist())

        return {
            "prediction": CLASS_NAMES[pred],
            "confidence": float(probs[0][pred])
        }

    def predict_from_bytes(self, image_bytes):
        if not image_bytes:
            return {"prediction": "no_transformer", "confidence": 0.0, "error": "Invalid image"}

        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
            tmp.write(image_bytes)
            tmp_path = tmp.name

        try:
            return self.predict(tmp_path)
        finally:
            try:
                os.unlink(tmp_path)
            except Exception:
                pass