from __future__ import annotations

import os
import tempfile
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from devsphere.services.ingestion_service import ingest_documents
from devsphere.processors.pdf_segmentation import process_pdf, group_pages


app = FastAPI(title="Devsphere Document Intelligence", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "devsphere-fastapi"}


async def _store_upload(upload: UploadFile, work_dir: str) -> str:
    suffix = Path(upload.filename or "upload.bin").suffix
    fd, path = tempfile.mkstemp(prefix="devsphere_", suffix=suffix, dir=work_dir)
    os.close(fd)
    data = await upload.read()
    with open(path, "wb") as f:
        f.write(data)
    return path


@app.post("/ingest-documents")
async def ingest_documents_api(
    sanctioned_drawing: UploadFile = File(...),
    gtp_tech_spec: Optional[UploadFile] = File(default=None),
    purchase_order: Optional[UploadFile] = File(default=None),
):
    if not sanctioned_drawing:
        raise HTTPException(status_code=400, detail="Sanctioned drawing is mandatory")

    workspace_dir = os.getcwd()
    temp_dir = os.path.join(workspace_dir, "temp", "devsphere_uploads")
    os.makedirs(temp_dir, exist_ok=True)

    sanction_path = await _store_upload(sanctioned_drawing, temp_dir)
    gtp_path = await _store_upload(gtp_tech_spec, temp_dir) if gtp_tech_spec else None
    po_path = await _store_upload(purchase_order, temp_dir) if purchase_order else None

    try:
        result = ingest_documents(
            sanctioned_drawing_path=sanction_path,
            gtp_path=gtp_path,
            po_path=po_path,
            workspace_dir=workspace_dir,
        )
        return result
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {exc}")


async def _classify_pdf_impl(pdf_file: UploadFile):
    if not pdf_file:
        raise HTTPException(status_code=400, detail="PDF file is mandatory")

    workspace_dir = os.getcwd()
    temp_dir = os.path.join(workspace_dir, "temp", "devsphere_uploads")
    os.makedirs(temp_dir, exist_ok=True)

    pdf_path = await _store_upload(pdf_file, temp_dir)
    try:
        page_results = process_pdf(pdf_path)
        groups = group_pages(page_results)
        return {
            "pages": page_results,
            "groups": groups,
        }
    finally:
        try:
            os.unlink(pdf_path)
        except Exception:
            pass


@app.post("/classify-pdf")
async def classify_pdf(file: UploadFile = File(...)):
    return await _classify_pdf_impl(file)


@app.post("/segment-pdf")
async def segment_pdf_alias(file: UploadFile = File(...)):
    return await _classify_pdf_impl(file)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("devsphere_fastapi:app", host="0.0.0.0", port=5010, reload=True)
