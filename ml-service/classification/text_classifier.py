from typing import Dict
import re

TYPE_KEYWORDS = {
    'CT': [r'CURRENT\s+TRANSFORMER', r'\bC\.T\.\b', r'\bCT\b', r'CT\s+RATIO', r'IS\s*2705'],
    'PT': [r'POTENTIAL\s+TRANSFORMER', r'\bP\.T\.\b', r'\bPT\b', r'IS\s*3156'],
    'POWER': [r'\bKVA\b', r'\bMVA\b', r'POWER\s+TRANSFORMER', r'IS\s*2026']
}

FILL_KEYWORDS = {
    'oil': [r'OIL\s+COOLED', r'OIL\s+FILLED', r'ONAN', r'TANK'],
    'dry': [r'DRY\s+TYPE', r'AIR\s+COOLED']
}

RE_SQRT3 = re.compile(r'√\s*3|SQRT\s*\(?3\)?|SQRT3', re.IGNORECASE)
RE_KV_V_PAIR = re.compile(r'\b\d+(?:\.\d+)?\s*(?:kV|KV)\b.*\b\d+(?:\.\d+)?\s*(?:V|KV)\b', re.IGNORECASE)
RE_VOLTAGE_RATIO = re.compile(r'\b\d+(?:\.\d+)?\s*(?:kV|KV|V)?\s*/\s*(?:√\s*3|3|SQRT\s*\(?3\)?|SQRT3)\b', re.IGNORECASE)
RE_CURRENT_UNIT = re.compile(r'\b\d+(?:\.\d+)?\s*A\b', re.IGNORECASE)


def _score_patterns(text: str, patterns) -> float:
    found = 0
    for p in patterns:
        if re.search(p, text, re.IGNORECASE):
            found += 1
    # scale to 0..1 with mild normalization
    return min(found / max(len(patterns) * 0.5, 1), 1.0)


def classify_text(text: str) -> Dict:
    upper = (text or '').upper()
    # strong PT clues
    pt_extra = 0.0
    if RE_SQRT3.search(upper) or RE_KV_V_PAIR.search(upper) or RE_VOLTAGE_RATIO.search(upper):
        pt_extra = 1.0

    type_scores = {}
    for t, patterns in TYPE_KEYWORDS.items():
        base = _score_patterns(upper, patterns)
        if t == 'PT':
            base = max(base, pt_extra)
        if t == 'CT' and RE_CURRENT_UNIT.search(upper):
            base = max(base, 0.8)
        type_scores[t] = round(min(base, 1.0), 3)

    fill_scores = {}
    for t, patterns in FILL_KEYWORDS.items():
        fill_scores[t] = round(_score_patterns(upper, patterns), 3)

    best = max(type_scores, key=type_scores.get)
    if sum(type_scores.values()) < 0.05:
        best = 'UNKNOWN'

    best_fill = max(fill_scores, key=fill_scores.get) if fill_scores else 'unknown'
    return {
        'type': best,
        'fill_type': best_fill if fill_scores.get(best_fill, 0) > 0.05 else 'unknown',
        'type_scores': type_scores,
        'fill_scores': fill_scores,
        'confidence': round(type_scores.get(best, 0.1) if best != 'UNKNOWN' else 0.1, 3)
    }
