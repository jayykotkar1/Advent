import numpy as np

from classification import fusion_classifier


def test_classify_prefers_pt_title_block_over_ct_noise(monkeypatch):
    fake_image = np.zeros((1000, 1000, 3), dtype=np.uint8)

    def fake_ocr(img):
        h, w = img.shape[:2]
        if (h, w) == (1000, 1000):
            return 'RANDOM FULL PAGE NOISE CURRENT TRANSFORMER'
        if (h, w) == (400, 500):
            return 'OUTDOOR OIL COOLED PT 33kV/√3 110V/√3'
        if (h, w) == (300, 1000):
            return 'DRAWING HEADER CURRENT TRANSFORMER'
        return ''

    monkeypatch.setattr(fusion_classifier, '_ocr_image', fake_ocr)
    monkeypatch.setattr(fusion_classifier.cv2, 'imread', lambda *_: fake_image)
    monkeypatch.setattr(fusion_classifier, 'classify_image', lambda _: {
        'type': 'CT',
        'fill_type': 'unknown',
        'type_scores': {'CT': 0.9, 'PT': 0.1, 'POWER': 0.0},
        'fill_scores': {},
        'confidence': 0.45,
        'method': 'heuristic',
    })

    result = fusion_classifier.classify('/tmp/fake.png', '')

    assert result['type'] == 'PT'
    assert result['confidence'] >= 0.9
    assert 'PT 33KV/√3 110V/√3' in result['ocr_text']
    assert result['debug']['region_texts']['title_block'].startswith('OUTDOOR OIL COOLED PT')
    assert result['debug']['vision_result']['type'] == 'CT'


def test_classify_returns_unknown_for_neutral_page(monkeypatch):
    fake_image = np.zeros((1000, 1000, 3), dtype=np.uint8)
    monkeypatch.setattr(fusion_classifier, '_ocr_image', lambda *_: '')
    monkeypatch.setattr(fusion_classifier.cv2, 'imread', lambda *_: fake_image)
    monkeypatch.setattr(fusion_classifier, 'classify_image', lambda _: {
        'type': 'UNKNOWN',
        'fill_type': 'unknown',
        'type_scores': {'CT': 0.0, 'PT': 0.0, 'POWER': 0.0},
        'fill_scores': {},
        'confidence': 0.1,
        'method': 'failed',
    })

    result = fusion_classifier.classify('/tmp/fake.png', '')

    assert result['type'] == 'UNKNOWN'
    assert result['confidence'] == 0.3
