import os
MAX_SIZE = 50 * 1024 * 1024
MAX_PAGES = 200
ALLOWED_EXTS = {'.pdf', '.png', '.jpg', '.jpeg'}

def validate_upload(file_storage):
    if not file_storage or not file_storage.filename:
        return {'valid': False, 'message': 'Empty file upload'}
    ext = os.path.splitext(file_storage.filename)[1].lower()
    if ext not in ALLOWED_EXTS:
        return {'valid': False, 'message': 'Unsupported file type'}
    file_storage.stream.seek(0, os.SEEK_END)
    size = file_storage.stream.tell()
    file_storage.stream.seek(0)
    if size > MAX_SIZE:
        return {'valid': False, 'message': 'File exceeds 50MB'}
    if ext == '.pdf':
        try:
            import pdfplumber
            with pdfplumber.open(file_storage.stream) as pdf:
                if len(pdf.pages) > MAX_PAGES:
                    file_storage.stream.seek(0)
                    return {'valid': False, 'message': f'PDF exceeds {MAX_PAGES} pages'}
            file_storage.stream.seek(0)
        except Exception:
            file_storage.stream.seek(0)
    return {'valid': True, 'message': 'ok'}
