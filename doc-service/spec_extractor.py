"""
Extracts transformer specifications from GTP/tender documents.
Returns canonical JSON matching the existing Express API schema.
"""

import re
from typing import Dict, List, Any

CANONICAL_SCHEMA = {
    "transformer_type": None,
    "rating_kva": None,
    "primary_voltage": None,
    "secondary_voltage": None,
    "frequency": 50,
    "phase": None,
    "core_type": None,
    "winding_type": None,
    "voltage_class_kv": None,
    "ct_ratios": [],
    "burden_metering_va": None,
    "burden_protection_va": None,
    "accuracy_class_metering": None,
    "accuracy_class_protection": None,
    "burden_va": None,
    "accuracy_class_pt": None,
    "cooling_type": None,
    "installation_type": None,
    "weight_kg": None,
    "oil_quantity_liters": None,
    "standard": None,
}

RULES = {
    "rating_kva": r"(\d+(?:\.\d+)?)\s*(?:KVA|kVA|kva)",
    "primary_voltage": r"(?:PRIMARY|HV|H\.V)\s*(?:VOLTAGE)?\s*[=:]\s*(\d+(?:,\d+)?)\s*(?:V|KV|kV)?",
    "secondary_voltage": r"(?:SECONDARY|LV|L\.V)\s*(?:VOLTAGE)?\s*[=:]\s*(\d+(?:,\d+)?)\s*(?:V|KV|kV)?",
    "frequency": r"(\d{2})\s*HZ",
    "weight_kg": r"(?:WEIGHT|WT)\s*[=:~]\s*(\d+(?:\.\d+)?)\s*KG",
    "oil_quantity": r"(?:OIL|OIL QUANTITY)\s*[=:]\s*(\d+(?:\.\d+)?)\s*(?:L|LITRES|LITERS)",
    "voltage_class": r"(\d+(?:\.\d+)?)\s*KV\s*(?:CLASS|SYSTEM)?",
    "burden_va": r"(?:BURDEN|VA)\s*[=:]\s*(\d+(?:\.\d+)?)\s*(?:VA)",
    "accuracy_class": r"(?:ACCURACY|CLASS)\s*[=:]\s*(0\.\d+S?|1|0\.5|5P\d+|10P\d+)",
}

CT_RATIO_PATTERN = re.compile(r"(\d+(?:-\d+)*)\s*/\s*(1|5)\s*(?:A)?", re.IGNORECASE)


def extract_transformer_spec(raw_text: str, tables: List[Dict] = None) -> Dict:
    spec = dict(CANONICAL_SCHEMA)
    upper = (raw_text or "").upper()

    if any(kw in upper for kw in ["CURRENT TRANSFORMER", "CT RATIO", "RATIO ERROR", "IS 2705"]):
        spec["transformer_type"] = "CT"
    elif any(kw in upper for kw in ["POTENTIAL TRANSFORMER", "VOLTAGE TRANSFORMER", "IS 3156"]):
        spec["transformer_type"] = "PT"
    elif any(kw in upper for kw in ["KVA", "DISTRIBUTION TRANSFORMER", "IS 2026", "IS 1180"]):
        spec["transformer_type"] = "POWER"

    # Fallback: try abbreviations and other indicators if no strong match
    if spec["transformer_type"] is None:
        import re as _re
        # √3 or SQRT(3) is a very strong PT indicator
        if _re.search(r"√\s*3|SQRT\s*\(?\s*3\s*\)?|1\.732", upper):
            spec["transformer_type"] = "PT"
        # P.T. or P T abbreviation
        elif _re.search(r"\bP\s*\.?\s*T\s*\.?\b", upper) and not _re.search(r"\bC\s*\.?\s*T\s*\.?\b", upper):
            spec["transformer_type"] = "PT"
        # C.T. abbreviation
        elif _re.search(r"\bC\s*\.?\s*T\s*\.?\b", upper):
            spec["transformer_type"] = "CT"
        # Voltage ratio pattern (e.g. 11kV/110V) → PT
        elif _re.search(r"\b\d+(?:\.\d+)?\s*KV\s*/\s*\d+(?:\.\d+)?\s*V\b", upper):
            spec["transformer_type"] = "PT"
        # Current ratio pattern (e.g. 200/5A) → CT
        elif _re.search(r"\b\d+\s*/\s*(?:1|5)\s*A\b", upper):
            spec["transformer_type"] = "CT"
        # Keywords that strongly suggest PT
        elif any(kw in upper for kw in ["VOLTAGE RATIO", "BURDEN VA", "VOLTAGE CLASS"]):
            spec["transformer_type"] = "PT"
        # Keywords that strongly suggest CT
        elif any(kw in upper for kw in ["CURRENT RATIO", "KNEE POINT", "KPV"]):
            spec["transformer_type"] = "CT"

    for field, pattern in RULES.items():
        match = re.search(pattern, upper)
        if match:
            raw_val = match.group(1).replace(",", "")
            try:
                spec[field] = float(raw_val) if "." in raw_val else int(raw_val)
            except ValueError:
                spec[field] = raw_val

    ct_matches = CT_RATIO_PATTERN.findall(raw_text or "")
    if ct_matches:
        spec["ct_ratios"] = []
        for primary_str, secondary_str in ct_matches[:6]:
            primaries = [int(x) for x in primary_str.split("-")]
            spec["ct_ratios"].append({
                "primary_current": primaries[0],
                "secondary_current": int(secondary_str),
                "tap_values": primaries,
            })

    if tables:
        spec = _extract_from_tables(spec, tables)

    if "THREE PHASE" in upper or "3-PHASE" in upper or "3 PHASE" in upper:
        spec["phase"] = "3"
    elif "SINGLE PHASE" in upper or "1-PHASE" in upper:
        spec["phase"] = "1"

    for keyword in ["OIL COOLED", "OIL-COOLED", "ONAN"]:
        if keyword in upper:
            spec["cooling_type"] = "Oil Cooled"
    for keyword in ["DRY TYPE", "AIR COOLED"]:
        if keyword in upper:
            spec["cooling_type"] = "Dry Type"
    if "OUTDOOR" in upper:
        spec["installation_type"] = "Outdoor"
    if "INDOOR" in upper:
        spec["installation_type"] = "Indoor"

    for std in ["IS 2705", "IS 3156", "IS 2026", "IS 1180", "IEC 61869"]:
        if std.replace(" ", "") in upper.replace(" ", ""):
            spec["standard"] = std
            break

    return spec


def _extract_from_tables(spec: Dict, tables: List[Dict]) -> Dict:
    for table in tables:
        for row in table.get("rows", []):
            if len(row) < 2:
                continue
            key_cell = str(row[0]).upper().strip()
            val_cell = str(row[-1]).strip()

            if "RATIO" in key_cell and spec["transformer_type"] == "CT":
                ct_matches = CT_RATIO_PATTERN.findall(val_cell)
                if ct_matches and not spec["ct_ratios"]:
                    spec["ct_ratios"] = [
                        {"primary_current": int(p.split("-")[0]), "secondary_current": int(s)}
                        for p, s in ct_matches
                    ]
            if "BURDEN" in key_cell:
                nums = re.findall(r"\d+(?:\.\d+)?", val_cell)
                if nums:
                    if "METERING" in key_cell:
                        spec["burden_metering_va"] = float(nums[0])
                    elif "PROTECTION" in key_cell:
                        spec["burden_protection_va"] = float(nums[0])
                    else:
                        spec["burden_va"] = float(nums[0])
            if "ACCURACY" in key_cell or "CLASS" in key_cell:
                if val_cell:
                    if "METERING" in key_cell:
                        spec["accuracy_class_metering"] = val_cell
                    elif "PROTECTION" in key_cell:
                        spec["accuracy_class_protection"] = val_cell
                    else:
                        spec["accuracy_class_pt"] = val_cell

    return spec


def spec_to_quotation_payload(spec: Dict) -> Dict:
    t_type = spec.get("transformer_type", "POWER")
    payload = {"transformer_type": t_type}

    if t_type == "POWER":
        payload.update({
            "rating": spec.get("rating_kva"),
            "primaryVoltage": spec.get("primary_voltage"),
            "secondaryVoltage": spec.get("secondary_voltage"),
            "frequency": spec.get("frequency", 50),
            "phase": spec.get("phase", "3"),
            "coreType": spec.get("core_type", "CRGO"),
            "windingType": spec.get("winding_type", "Copper"),
        })
    elif t_type == "CT":
        payload.update({
            "voltageClass": spec.get("voltage_class_kv"),
            "ct_ratios": spec.get("ct_ratios", []),
            "burden": {
                "metering": spec.get("burden_metering_va"),
                "protection": spec.get("burden_protection_va"),
            },
            "accuracy_class": {
                "metering": spec.get("accuracy_class_metering", "0.5"),
                "protection": spec.get("accuracy_class_protection", "5P10"),
            },
            "coolingType": spec.get("cooling_type", "Oil Cooled"),
            "installation": spec.get("installation_type", "Outdoor"),
        })
    elif t_type == "PT":
        payload.update({
            "primaryVoltage": spec.get("primary_voltage"),
            "secondaryVoltage": spec.get("secondary_voltage", 110),
            "burden_va": spec.get("burden_va"),
            "accuracyClass_pt": spec.get("accuracy_class_pt", "0.5"),
            "coolingType": spec.get("cooling_type", "Oil Cooled"),
        })

    return {k: v for k, v in payload.items() if v is not None}
