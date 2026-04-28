from devsphere.processors.pdf_segmentation import classify_page, group_pages


def test_classify_page_ct_rule_text():
    text = "CURRENT TRANSFORMER FRONT VIEW SIDE VIEW Ratio 800-400-200/1-1-1 A"
    out = classify_page(text, {"height_px": 2400, "width_px": 1200, "insulator_present": True})
    assert out["type"] == "CT"
    assert out["confidence"] >= 0.7


def test_classify_page_pt_rule_text():
    text = "POTENTIAL TRANSFORMER 11000/√3 - 110V/√3"
    out = classify_page(text, {"height_px": 1400, "width_px": 2400, "insulator_present": False})
    assert out["type"] == "PT"
    assert out["confidence"] >= 0.7


def test_classify_page_pt_overrides_ct_noise():
    text = "CURRENT TRANSFORMER 33kV/√3 - 110V/√3"
    out = classify_page(text, {"height_px": 1800, "width_px": 2200, "insulator_present": True})
    assert out["type"] == "PT"
    assert out["confidence"] >= 0.85


def test_classify_page_unknown_low_confidence():
    out = classify_page("random table page", {"height_px": 1000, "width_px": 1000, "insulator_present": False})
    assert out["type"] == "UNKNOWN"


def test_group_pages_consecutive_sections():
    results = [
        {"page": 1, "type": "CT", "confidence": 0.9},
        {"page": 2, "type": "CT", "confidence": 0.8},
        {"page": 3, "type": "CT", "confidence": 0.85},
        {"page": 4, "type": "UNKNOWN", "confidence": 0.35},
        {"page": 10, "type": "PT", "confidence": 0.88},
        {"page": 11, "type": "PT", "confidence": 0.86},
        {"page": 12, "type": "PT", "confidence": 0.84},
    ]
    grouped = group_pages(results)

    assert grouped[0]["type"] == "CT"
    assert grouped[0]["pages"] == [1, 2, 3]
    assert grouped[1]["type"] == "PT"
    assert grouped[1]["pages"] == [10, 11, 12]
