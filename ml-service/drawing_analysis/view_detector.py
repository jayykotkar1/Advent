import os
from typing import Dict
VIEWS=['front_view','top_view','side_view','isometric_view']
COMPONENTS=['tank','bushing','terminal','mounting_base','insulator','conservator','radiator','nameplate']
MODEL_PATH=os.path.join(os.path.dirname(__file__),'weights','drawing_yolo.pt')
_model=None
def _load_model():
    global _model
    if _model is not None: return _model
    try:
        from ultralytics import YOLO
        if os.path.exists(MODEL_PATH):
            _model=YOLO(MODEL_PATH)
            return _model
    except ImportError:
        pass
    return None
def detect_views_and_components(image_path:str)->Dict:
    model=_load_model()
    return _yolo_detect(model,image_path) if model else _rule_based_detect(image_path)
def _yolo_detect(model,image_path:str)->Dict:
    results=model(image_path,conf=0.4,verbose=False)
    views,components=[],[]
    for r in results:
        for box in r.boxes:
            label=model.names[int(box.cls)]
            entry={'label':label,'bbox':[round(x) for x in box.xyxy[0].tolist()],'confidence':round(float(box.conf),3)}
            (views if label in VIEWS else components).append(entry) if (label in VIEWS or label in COMPONENTS) else None
    return {'views':views,'components':components,'method':'yolo'}
def _rule_based_detect(image_path:str)->Dict:
    try:
        import cv2
        img=cv2.imread(image_path)
        if img is None: return {'views':[],'components':[],'method':'rule_based_failed'}
        h,w=img.shape[:2]
        views=[]
        for i,l in enumerate(['side_view','front_view','top_view']):
            x1=int(w*i/3); x2=int(w*(i+1)/3)
            views.append({'label':l,'bbox':[x1,0,x2,h],'confidence':0.3})
        return {'views':views,'components':[],'method':'rule_based'}
    except Exception as e:
        return {'views':[],'components':[],'method':'failed','error':str(e)}
