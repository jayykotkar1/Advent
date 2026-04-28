import re
import cv2

def is_drawing_page(image_path: str, ocr_text: str) -> float:
    score = 0.0
    text = (ocr_text or '').upper()
    try:
        img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
        if img is not None and img.size > 0:
            edges = cv2.Canny(img, 100, 200)
            density = float((edges > 0).sum()) / float(edges.size)
            if density > 0.12:
                score += 0.35
    except Exception:
        pass
    if re.search(r'\d+\s*(MM)', text) or '→' in (ocr_text or ''):
        score += 0.25
    if any(k in text for k in ['FRONT VIEW','TOP VIEW','SIDE VIEW','PLAN VIEW','ELEVATION','SECTION']):
        score += 0.20
    if any(k in text for k in ['BUSHING','TERMINAL','TANK','INSULATOR','MOUNTING']):
        score += 0.15
    if text.count(':') + text.count('|') > 10:
        score -= 0.30
    if any(text.strip().startswith(h) for h in ['SPECIFICATION','TECHNICAL DATA','GENERAL ARRANGEMENT']):
        score -= 0.20
    return max(0.0, min(1.0, score))
