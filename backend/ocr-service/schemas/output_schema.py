"""
Output Schema — ensures the VLM response matches the required
JSON structure, filling in defaults for any missing fields.
"""


def build_output(vlm_data: dict) -> dict:
    """
    Normalize the VLM-extracted data into the final API response
    shape. Ensures every expected field exists with a sensible
    default even if the VLM omitted it.
    """
    meta = vlm_data.get("meta", {})
    transformer = vlm_data.get("transformer", {})
    dimensions = vlm_data.get("dimensions", {})
    tank = dimensions.get("tank", {})

    return {
        "meta": {
            "title": meta.get("title", ""),
            "company": meta.get("company", ""),
            "drawing_number": meta.get("drawing_number", ""),
            "revision": meta.get("revision", ""),
            "units": meta.get("units", "mm"),
        },
        "transformer": {
            "type": transformer.get("type", ""),
            "rating_kva": transformer.get("rating_kva", ""),
            "voltage_primary": transformer.get("voltage_primary", ""),
            "voltage_secondary": transformer.get("voltage_secondary", ""),
            "phase": transformer.get("phase", ""),
            "frequency": transformer.get("frequency", ""),
        },
        "dimensions": {
            "overall_height": dimensions.get("overall_height", ""),
            "overall_width": dimensions.get("overall_width", ""),
            "overall_depth": dimensions.get("overall_depth", ""),
            "tank": {
                "height": tank.get("height", ""),
                "width": tank.get("width", ""),
                "depth": tank.get("depth", ""),
            },
        },
        "components": vlm_data.get("components", []),
        "views": {
            "top_view": vlm_data.get("views", {}).get("top_view", False),
            "front_view": vlm_data.get("views", {}).get("front_view", False),
            "side_view": vlm_data.get("views", {}).get("side_view", False),
        },
        "annotations": vlm_data.get("annotations", []),
        "raw_text": vlm_data.get("raw_text", ""),
    }
