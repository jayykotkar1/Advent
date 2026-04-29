"""
Configuration constants for the OCR microservice.
"""

import os
from dotenv import load_dotenv

load_dotenv()  # reads .env in the same directory

# ------------------------------------------------------------------ #
#  Server                                                              #
# ------------------------------------------------------------------ #

HOST = os.getenv("OCR_HOST", "0.0.0.0")
PORT = int(os.getenv("OCR_PORT", 8000))
DEBUG = os.getenv("OCR_DEBUG", "true").lower() == "true"

# ------------------------------------------------------------------ #
#  Upload                                                              #
# ------------------------------------------------------------------ #

MAX_FILE_SIZE_MB = 50
TEMP_UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "temp_uploads")
os.makedirs(TEMP_UPLOAD_DIR, exist_ok=True)

# ------------------------------------------------------------------ #
#  HuggingFace Inference API                                           #
# ------------------------------------------------------------------ #

# API token — get yours free at https://huggingface.co/settings/tokens
# Required for authenticated access (higher rate limits, gated models).
HF_API_TOKEN = os.getenv("HF_API_TOKEN", "")

# Inference provider — which backend serves the model.
# Available providers for vision models:
#   "novita"   → serves Qwen3-VL-8B-Instruct
#   "ovhcloud" → serves Qwen2.5-VL-72B-Instruct
# Leave empty to let HuggingFace pick automatically.
HF_PROVIDER = os.getenv("HF_PROVIDER", "novita")

# Model name on HuggingFace:
#   "Qwen/Qwen3-VL-8B-Instruct"      (fast, good quality — via novita)
#   "Qwen/Qwen2.5-VL-72B-Instruct"   (slower, best quality — via ovhcloud)
VLM_MODEL_NAME = os.getenv("VLM_MODEL_NAME", "Qwen/Qwen3-VL-8B-Instruct")

# Maximum tokens the model can generate in one response
VLM_MAX_TOKENS = int(os.getenv("VLM_MAX_TOKENS", 4096))

