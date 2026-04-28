from typing import Dict
def classify_image(image_path:str)->Dict:
    try:
        from PIL import Image
        img=Image.open(image_path); w,h=img.size; r=h/w if w else 1
        t='CT' if r>1.8 else ('POWER' if r<1.2 else 'PT')
        s={'CT':0.0,'PT':0.0,'POWER':0.0}; s[t]=0.45
        return {'type':t,'fill_type':'unknown','type_scores':s,'fill_scores':{},'confidence':0.45,'method':'heuristic'}
    except Exception:
        return {'type':'UNKNOWN','fill_type':'unknown','type_scores':{},'fill_scores':{},'confidence':0.1,'method':'failed'}
