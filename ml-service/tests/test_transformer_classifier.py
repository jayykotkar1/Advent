import numpy as np

import transformer_classifier
from transformer_classifier import classify_transformer_image, get_regions


def test_classify_transformer_image_prefers_title_block_pt(monkeypatch):
    image = np.zeros((1000, 1000, 3), dtype=np.uint8)

    def fake_ocr(region, cfg=None):
        h, w = region.shape[:2]
        if (h, w) == (300, 350):
            return 'POTENTIAL TRANSFORMER 11kV / 110V √3 BURDEN 10VA'
        if (h, w) == (180, 1000):
            return 'VOLTAGE TRANSFORMER 11kV / 110V'
        if (h, w) == (1000, 1000):
            return 'RANDOM FULL PAGE NOISE 100/5A'
        return ''

    monkeypatch.setattr('transformer_classifier.ocr_image', fake_ocr)
    monkeypatch.setattr('transformer_classifier.pytesseract.image_to_osd', lambda *_args, **_kwargs: 'Rotate: 0\n')

    result = classify_transformer_image(image)

    assert result.type == 'PT'
    assert result.confidence >= 0.9
    assert result.scores['PT'] > result.scores['CT']
    assert result.debug['score_breakdown']['weighted_totals']['PT'] > result.debug['score_breakdown']['weighted_totals']['CT']
    assert result.debug['title_block_text'].startswith('POTENTIAL TRANSFORMER')
    assert result.warnings == []


def test_auto_rotate_applies_osd_rotation(monkeypatch):
    image = np.zeros((600, 800, 3), dtype=np.uint8)
    calls = {}

    monkeypatch.setattr(transformer_classifier.pytesseract, 'image_to_osd', lambda *_args, **_kwargs: 'Rotate: 90\n')

    def fake_warp_affine(img, matrix, size, **kwargs):
        calls['rotated'] = True
        calls['size'] = size
        return img

    monkeypatch.setattr(transformer_classifier.cv2, 'warpAffine', fake_warp_affine)

    rotated = transformer_classifier.auto_rotate(image)

    assert calls['rotated'] is True
    assert calls['size'] == (800, 600)
    assert rotated.shape == image.shape


def test_classify_transformer_image_returns_unknown_when_signals_are_weak(monkeypatch):
    image = np.zeros((1400, 1000, 3), dtype=np.uint8)

    monkeypatch.setattr('transformer_classifier.ocr_image', lambda *_args, **_kwargs: '')
    monkeypatch.setattr('transformer_classifier.pytesseract.image_to_osd', lambda *_args, **_kwargs: 'Rotate: 0\n')

    result = classify_transformer_image(image)

    assert result.type == 'UNKNOWN'
    assert result.confidence == 0.3
    assert result.scores['CT'] == 0.0
    assert result.scores['PT'] == 0.0
    assert any('UNKNOWN' in warning for warning in result.warnings)


def test_classify_transformer_image_uses_visual_pt_fallback(monkeypatch):
    image = np.zeros((800, 1000, 3), dtype=np.uint8)

    monkeypatch.setattr('transformer_classifier.ocr_image', lambda *_args, **_kwargs: '')
    monkeypatch.setattr('transformer_classifier.pytesseract.image_to_osd', lambda *_args, **_kwargs: 'Rotate: 0\n')

    result = classify_transformer_image(image)

    assert result.type == 'PT'
    assert result.confidence == 0.6
    assert result.debug['visual_fallback']['used'] is True
    assert result.debug['visual_fallback']['pt_visual'] is True


def test_get_regions_uses_percentage_geometry():
    image = np.zeros((1200, 800, 3), dtype=np.uint8)
    regions = get_regions(image)

    assert regions['full_image'].shape[:2] == (1200, 800)
    assert regions['title_block'].shape[:2] == (360, 280)
    assert regions['header'].shape[:2] == (216, 800)
