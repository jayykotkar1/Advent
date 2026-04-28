from flask import Flask,request,jsonify,send_from_directory
from flask_cors import CORS
import os,uuid
from parametric.ct_builder import build_ct_model
from parametric.pt_builder import build_pt_model
from parametric.power_builder import build_power_model
app=Flask(__name__); CORS(app)
OUTPUT_DIR=os.path.join(os.path.dirname(__file__),'output'); os.makedirs(OUTPUT_DIR,exist_ok=True)

def _num(v, default):
    try:
        if v is None:
            return float(default)
        return float(v)
    except (TypeError, ValueError):
        return float(default)

def _normalize_dimensions(transformer_type, raw):
    """Map UI fields (kVA, voltages, currents) to mm for trimesh builders when *_mm omitted."""
    raw = raw or {}
    t = (transformer_type or 'PT').upper()
    if t == 'POWER':
        kva = _num(raw.get('rating') or raw.get('transformer_rating'), 100)
        hv = _num(raw.get('primary_voltage'), 11000)
        scale = max(0.65, min(1.85, (kva / 100.0) ** 0.35))
        hv_scale = max(0.9, min(1.22, (hv / 11000.0) ** 0.12))
        s = scale * hv_scale
        out = dict(raw)
        out.setdefault('height_mm', int(1400 * s))
        out.setdefault('width_mm', int(900 * s))
        out.setdefault('depth_mm', int(700 * s))
        out.setdefault('bushing_height_mm', int(450 * min(1.15, s)))
        out.setdefault('bushing_diameter_mm', int(100 * min(1.1, s)))
        out.setdefault('conservator_diameter_mm', int(150 * min(1.08, s)))
        out.setdefault('conservator_length_mm', int(600 * min(1.1, s)))
        out.setdefault('radiator_count',6 if kva < 500 else 8)
        return out
    if t == 'PT':
        pv = _num(raw.get('primary_voltage'), 11000)
        ratio = max(0.85, min(1.45, (pv / 11000.0) ** 0.22))
        out = dict(raw)
        out.setdefault('height_mm', int(900 * ratio))
        out.setdefault('width_mm', int(350 * ratio))
        out.setdefault('depth_mm', int(350 * ratio))
        return out
    if t == 'CT':
        pc = _num(raw.get('primary_current'), 600)
        ratio = max(0.8, min(1.55, (pc / 600.0) ** 0.28))
        out = dict(raw)
        out.setdefault('height_mm', int(800 * ratio))
        out.setdefault('width_mm', int(300 * ratio))
        out.setdefault('depth_mm', int(300 * ratio))
        return out
    return raw

@app.route('/health')
def health(): return jsonify({'status':'healthy','service':'cad-service','port':5004})
@app.route('/build-model',methods=['POST'])
def build_model():
    body=request.get_json() or {}
    t=(body.get('transformer_type') or 'PT').upper()
    if t not in ('CT','PT','POWER'):
        t='PT'
    d=_normalize_dimensions(t, body.get('dimensions') or {})
    mid=str(uuid.uuid4()); out=os.path.join(OUTPUT_DIR,f'{mid}.glb')
    result = build_ct_model(d,out) if t=='CT' else build_pt_model(d,out) if t=='PT' else build_power_model(d,out)
    return jsonify({'model_id':mid,'glb_url':f'/models/{mid}.glb','thumbnail_url':f'/models/{mid}.png','method':result.get('method','trimesh'),'dimensions_used':result.get('dimensions_used',d)})
@app.route('/models/<filename>')
def serve_model(filename): return send_from_directory(OUTPUT_DIR,filename)
if __name__=='__main__': app.run(host='0.0.0.0',port=5004,debug=False)
