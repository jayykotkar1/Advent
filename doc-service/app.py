from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import os, uuid, tempfile, traceback, requests
from ocr_engine import run_ocr, get_ocr_engine_name
from table_extractor import extract_tables
from drawing_detector import is_drawing_page
from text_normalizer import normalize_transformer_text
from utils.pdf_to_images import pdf_to_images
from utils.file_validator import validate_upload

app = Flask(__name__)
CORS(app)
UPLOAD_DIR = os.path.join(tempfile.gettempdir(), 'doc_service_uploads')
os.makedirs(UPLOAD_DIR, exist_ok=True)

CAD_SERVICE_URL = os.environ.get('CAD_SERVICE_URL', 'http://localhost:5004')

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'service': 'doc-service',
        'port': 5003,
        'ocr_engine': get_ocr_engine_name(),
    })

@app.route('/ingest', methods=['POST'])
def ingest():
    if 'file' not in request.files:
        return jsonify({'error':"No file uploaded. Use field name 'file'"}), 400
    file = request.files['file']
    validation = validate_upload(file)
    if not validation['valid']:
        return jsonify({'error': validation['message']}), 400

    doc_id = str(uuid.uuid4())
    ext = os.path.splitext(file.filename)[1].lower()
    save_path = os.path.join(UPLOAD_DIR, f'{doc_id}{ext}')
    file.save(save_path)
    page_images = []
    try:
        page_images = pdf_to_images(save_path) if ext == '.pdf' else [save_path]
        pages, all_text_parts = [], []
        for idx, img_path in enumerate(page_images):
            page_num = idx + 1
            raw_text = run_ocr(img_path)
            clean_text = normalize_transformer_text(raw_text)
            all_text_parts.append(clean_text)
            drawing_conf = is_drawing_page(img_path, clean_text)
            page_type = 'drawing' if drawing_conf > 0.65 else ('mixed' if drawing_conf > 0.35 else 'text')
            tables = extract_tables(save_path, page_num) if page_type in ('text','mixed') and ext == '.pdf' else []
            pages.append({'page_number':page_num,'type':page_type,'ocr_text':clean_text,'tables':tables,'drawing_confidence':round(drawing_conf,3)})
        return jsonify({
            'document_id': doc_id,
            'total_pages': len(pages),
            'pages': pages,
            'raw_text_combined': '\n\n'.join(all_text_parts),
            'ocr_engine': get_ocr_engine_name(),
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error':str(e)}), 500
    finally:
        for p in page_images:
            if p != save_path and os.path.exists(p):
                try: os.remove(p)
                except OSError: pass
        if os.path.exists(save_path):
            os.remove(save_path)

@app.route('/extract-spec', methods=['POST'])
def extract_spec():
    from spec_extractor import extract_transformer_spec
    body = request.get_json()
    if not body or 'raw_text' not in body:
        return jsonify({'error':"Provide 'raw_text' in request body"}), 400
    return jsonify(extract_transformer_spec(raw_text=body['raw_text'], tables=body.get('tables', [])))

@app.route('/parse-po', methods=['POST'])
def parse_po_route():
    from po_parser import parse_po
    body = request.get_json()
    if not body or 'raw_text' not in body:
        return jsonify({'error':"'raw_text' required"}), 400
    return jsonify(parse_po(raw_text=body['raw_text'], tables=body.get('tables', [])))

@app.route('/generate-bom', methods=['POST'])
def generate_bom():
    from po_parser import generate_bom_excel
    body = request.get_json()
    if not body or 'unit_bom' not in body:
        return jsonify({'error':"'unit_bom' and 'quantity' required"}), 400
    quantity = int(body.get('quantity', 1))
    with tempfile.NamedTemporaryFile(suffix='.xlsx', delete=False) as tmp:
        tmp_path = tmp.name
    try:
        generate_bom_excel(body['unit_bom'], quantity, tmp_path)
        return send_file(tmp_path, as_attachment=True, download_name=f'BOM_x{quantity}.xlsx', mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


@app.route('/ingest-and-build', methods=['POST'])
def ingest_and_build():
    """End-to-end pipeline: PDF upload → OCR → spec extraction → 3D model generation.

    This endpoint chains together:
    1. Google Vision OCR on each page
    2. Transformer spec extraction from OCR text
    3. Parametric 3D model generation via cad-service

    Returns the OCR results, extracted specs, and the 3D model URL.
    """
    from spec_extractor import extract_transformer_spec

    if 'file' not in request.files:
        return jsonify({'error': "No file uploaded. Use field name 'file'"}), 400
    file = request.files['file']
    validation = validate_upload(file)
    if not validation['valid']:
        return jsonify({'error': validation['message']}), 400

    doc_id = str(uuid.uuid4())
    ext = os.path.splitext(file.filename)[1].lower()
    save_path = os.path.join(UPLOAD_DIR, f'{doc_id}{ext}')
    file.save(save_path)
    page_images = []

    try:
        # Step 1: OCR
        page_images = pdf_to_images(save_path) if ext == '.pdf' else [save_path]
        pages, all_text_parts, all_tables = [], [], []
        for idx, img_path in enumerate(page_images):
            page_num = idx + 1
            raw_text = run_ocr(img_path)
            clean_text = normalize_transformer_text(raw_text)
            all_text_parts.append(clean_text)
            drawing_conf = is_drawing_page(img_path, clean_text)
            page_type = 'drawing' if drawing_conf > 0.65 else ('mixed' if drawing_conf > 0.35 else 'text')
            tables = extract_tables(save_path, page_num) if page_type in ('text', 'mixed') and ext == '.pdf' else []
            all_tables.extend(tables)
            pages.append({
                'page_number': page_num,
                'type': page_type,
                'ocr_text': clean_text,
                'tables': tables,
                'drawing_confidence': round(drawing_conf, 3),
            })

        combined_text = '\n\n'.join(all_text_parts)

        # Step 2: Extract transformer spec
        spec = extract_transformer_spec(raw_text=combined_text, tables=all_tables)
        transformer_type = (spec.get('transformer_type') or 'PT').upper()

        # Step 3: Build dimensions for 3D model from extracted spec
        dimensions = {}
        if spec.get('rating_kva'):
            dimensions['rating'] = spec['rating_kva']
        if spec.get('primary_voltage'):
            dimensions['primary_voltage'] = spec['primary_voltage']
        if spec.get('secondary_voltage'):
            dimensions['secondary_voltage'] = spec['secondary_voltage']
        if spec.get('weight_kg'):
            dimensions['weight_kg'] = spec['weight_kg']
        # For CT, extract primary current from ratios
        if transformer_type == 'CT' and spec.get('ct_ratios'):
            first_ratio = spec['ct_ratios'][0]
            if first_ratio.get('primary_current'):
                dimensions['primary_current'] = first_ratio['primary_current']

        # Step 4: Call cad-service to build 3D model
        model_result = None
        try:
            cad_response = requests.post(
                f'{CAD_SERVICE_URL}/build-model',
                json={
                    'transformer_type': transformer_type,
                    'dimensions': dimensions,
                },
                timeout=30,
            )
            if cad_response.ok:
                model_result = cad_response.json()
                # Rewrite the GLB URL to be full CAD service URL
                if model_result.get('glb_url'):
                    model_result['glb_url'] = f"{CAD_SERVICE_URL}{model_result['glb_url']}"
                if model_result.get('thumbnail_url'):
                    model_result['thumbnail_url'] = f"{CAD_SERVICE_URL}{model_result['thumbnail_url']}"
        except Exception as cad_err:
            model_result = {'error': f'CAD service unavailable: {cad_err}'}

        return jsonify({
            'success': True,
            'document_id': doc_id,
            'total_pages': len(pages),
            'pages': pages,
            'raw_text_combined': combined_text,
            'ocr_engine': get_ocr_engine_name(),
            'spec': spec,
            'transformer_type': transformer_type,
            'dimensions_used': dimensions,
            'model': model_result,
        })

    except Exception as e:
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500
    finally:
        for p in page_images:
            if p != save_path and os.path.exists(p):
                try:
                    os.remove(p)
                except OSError:
                    pass
        if os.path.exists(save_path):
            os.remove(save_path)


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5003, debug=False)

