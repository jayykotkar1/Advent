import re
from typing import Dict, List
DIMENSION_LABELS={'height':['HEIGHT','H','OVERALL HEIGHT','TOTAL HEIGHT'],'width':['WIDTH','W','OVERALL WIDTH'],'depth':['DEPTH','D','LENGTH','L'],'bushing_height':['BUSHING HEIGHT','HV BUSHING','LV BUSHING'],'mounting_hole_pcd':['PCD','BOLT CIRCLE','MOUNTING']}
def extract_dimensions(ocr_text:str,tables:List[Dict]=None)->Dict:
    dims={k:None for k in ['height_mm','width_mm','depth_mm','bushing_height_mm','mounting_hole_pcd_mm']}
    raw=[]
    for line in (ocr_text or '').upper().split('\n'):
        for key,kws in DIMENSION_LABELS.items():
            if any(kw in line for kw in kws):
                nums=re.findall(r'\d{2,5}',line)
                if nums:
                    val=int(nums[0]); dk=f'{key}_mm'
                    if 50<=val<=10000 and dk in dims and dims[dk] is None:
                        dims[dk]=val; raw.append({'source_line':line.strip(),'field':dk,'value':val})
    filled=sum(1 for v in dims.values() if v is not None)
    conf='high' if filled>=3 else ('medium' if filled>=1 else 'low')
    return {**dims,'confidence':conf,'raw_matches':raw[:20]}
