from devsphere.extractors.drawing_extractor import extract_drawing_data_from_text
from devsphere.processors.normalizer import normalize_extracted_data
from devsphere.processors.page_selector import select_pages_from_texts


def test_case_1_ct_ga_page_3():
    text = """
    CURRENT TRANSFORMER
    GENERAL ARRANGEMENT
    FRONT VIEW  SIDE VIEW
    33 kV
    Ratio: 800-400-200/1-1-1 A
    Core-1: 5P20 30 VA
    Core-2: 5P20 30 VA
    Core-3: 0.2S 15 VA
    Height 2650 mm
    Base 720 mm
    """

    parsed = extract_drawing_data_from_text(text)

    assert parsed["type"] == "CT"
    assert parsed["ct_ratio"]["primary"] == [800, 400, 200]
    assert parsed["ct_ratio"]["secondary"] == 1


def test_case_2_pt_ga_page_16():
    text = """
    POTENTIAL TRANSFORMER
    GA DRAWING
    FRONT VIEW SIDE VIEW TOP VIEW
    33 kV
    Ratio 11000/√3 - 110V/√3
    Accuracy 0.2
    Burden 30 VA
    """

    parsed = extract_drawing_data_from_text(text)

    assert parsed["type"] == "PT"
    assert parsed["pt_ratio"] is not None
    assert "11000" in parsed["pt_ratio"]["primary"]


def test_case_3_drawing_plus_gtp_merge():
    drawing = extract_drawing_data_from_text(
        "CURRENT TRANSFORMER 33 kV FRONT VIEW SIDE VIEW Ratio 800-400-200/1-1-1 A 5P20 30 VA"
    )
    gtp = {
        "voltage_kv": 33,
        "frequency_hz": 50,
        "insulation_level": "BIL 170 kV",
        "short_circuit_rating": "SHORT CIRCUIT RATING: 25 kA/1s",
        "accuracy_class": ["5P20", "0.2S"],
        "phase": "Single",
        "cooling": "Oil Cooled",
        "installation": "Outdoor",
    }

    normalized = normalize_extracted_data(drawing, gtp=gtp, po={"bom_items": [{"quantity": "3", "unit": "NOS", "description": "HV BUSHING"}]})

    assert normalized["type"] == "CT"
    assert normalized["frequency_hz"] == 50
    assert normalized["boq_reference"]["status"] == "ready"
    assert len(normalized["bom_items"]) == 1


def test_page_selection_ct_prefers_ga_page_3():
    pages = [
        "Cover page",
        "Terminal box arrangement table",
        "CURRENT TRANSFORMER GENERAL ARRANGEMENT FRONT VIEW SIDE VIEW TOP VIEW DRAWING NO 2650 mm 720 mm",
        "Only table values and dimensions 20 mm",
    ]

    selected = select_pages_from_texts(pages, max_pages=1)
    assert selected == [3]


def test_page_selection_pt_prefers_ga_page_16():
    pages = ["Table and notes only"] * 15
    pages.append("POTENTIAL TRANSFORMER GA DRAWING FRONT VIEW SIDE VIEW TITLE BLOCK 1800 mm 640 mm")

    selected = select_pages_from_texts(pages, max_pages=1)
    assert selected == [16]
