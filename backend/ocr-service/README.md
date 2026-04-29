# OCR Microservice — Transformer Drawing Extraction

Python microservice that extracts structured data from engineering drawing images using **Qwen2.5-VL** vision-language model via the **HuggingFace Inference API** (no local model download required).

## Architecture

```
app.py (Flask endpoint)
├── pipeline/
│   └── vlm_engine.py       # HF Inference API client — image → structured JSON
├── schemas/
│   └── output_schema.py    # JSON output normalizer
├── utils/
│   └── pdf_handler.py      # PDF → image conversion
└── config.py               # Configuration constants
```

The VLM approach replaces the traditional multi-stage OCR pipeline (preprocessing → OCR → layout parsing → entity extraction) with a single inference pass that understands the drawing and returns structured data directly.

Images are sent to HuggingFace's hosted Qwen2.5-VL model as base64-encoded payloads — **no GPU, no 15 GB download, no PyTorch required**.

## Setup

### Prerequisites
- Python 3.10+
- A free [HuggingFace API token](https://huggingface.co/settings/tokens)
- poppler-utils (for PDF support): `sudo apt install poppler-utils`

### Installation
```bash
cd backend/ocr-service
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Configure your HF token
```bash
export HF_API_TOKEN=hf_your_token_here
```

### Run
```bash
python app.py
```

Service starts on `http://localhost:8000`

## API

### `POST /process`
Upload a drawing image for extraction.

```bash
curl -X POST http://localhost:8000/process \
  -F "file=@drawing.png"
```

### `GET /health`
Health check endpoint.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OCR_HOST` | `0.0.0.0` | Bind address |
| `OCR_PORT` | `8000` | Port |
| `OCR_DEBUG` | `true` | Flask debug mode |
| `HF_API_TOKEN` | *(required)* | HuggingFace API token |
| `VLM_MODEL_NAME` | `Qwen/Qwen2.5-VL-7B-Instruct` | HuggingFace model ID |
| `VLM_MAX_TOKENS` | `4096` | Max tokens in model response |

## Rate Limits & Alternatives

The **free** HF Inference API has rate limits. If you hit them, you have options:

1. **HF Pro subscription** ($9/mo) — higher rate limits on the same API
2. **HF Inference Endpoints** — dedicated GPU endpoint, pay-per-use, no rate limits
3. **Local mode** — check out the `local-inference` branch which downloads and runs the model locally (requires GPU + ~15 GB disk)
