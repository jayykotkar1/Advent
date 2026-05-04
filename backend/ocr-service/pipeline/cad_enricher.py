"""
CAD Enricher — Transforms raw VLM extraction into parametric,
CAD-ready JSON using engineering domain knowledge.

Fully dynamic: works with any transformer type (CT, PT, or others)
and any set of components. VLM-extracted dimensions are always
preferred; template defaults are fallbacks only.

Stage 2 of the pipeline:
  Drawing Image → [VLM Engine] → raw JSON → [CAD Enricher] → CAD-ready JSON
"""

import copy
import re


# ------------------------------------------------------------------ #
#  VLM shape → CAD feature_type mapping                                #
# ------------------------------------------------------------------ #

_SHAPE_TO_FEATURE = {
    "cylinder": "cylinder",
    "tube":     "cylinder",
    "ring":     "cylinder",
    "box":      "extrude",
    "plate":    "extrude",
    "channel":  "extrude",
    "disc":     "cylinder",
    "frustum":  "revolve",
    "dome":     "revolve",
    "custom":   "extrude",
}


# ------------------------------------------------------------------ #
#  BOM Name → Component ID mapping                                     #
# ------------------------------------------------------------------ #

_NAME_MAP = [
    # Structural (handled in structural pass — skipped in BOM)
    (["tank material", "tank body"],                   "tank_body"),
    (["bushing", "insulator", "porcelain"],            "insulator"),
    (["primary winding terminal", "primary terminal"], "primary_terminal"),
    (["hv bushing", "hv terminal", "high voltage"],    "hv_bushing"),
    # Accessories (enriched from BOM)
    (["secondary terminal box", "secondary terminal"], "secondary_terminal_box"),
    (["oil level indicator", "oil gauge"],             "oil_level_indicator"),
    (["pressure release", "prd"],                      "pressure_release_device"),
    (["oil filling cap", "oil cap"],                   "oil_filling_cap"),
    (["name plate", "nameplate", "rating plate"],      "name_plate"),
    (["earthing terminal", "earth terminal"],          "earthing_terminal"),
    (["lifting lug", "lifting eye"],                   "lifting_lug"),
    (["nitrogen", "n2 valve", "gas valve"],            "n2_valve"),
    (["shunting link", "ratio change", "tap link"],    "shunting_link"),
    (["oil drain plug", "drain plug", "drain valve"],  "oil_drain_plug"),
    (["lv bushing", "lv terminal", "low voltage"],     "lv_terminal_box"),
    (["conservator"],                                  "conservator"),
    (["surge arrester", "lightning arrester"],          "surge_arrester"),
    (["fuse", "hrc fuse"],                             "fuse"),
    (["breather", "silica gel"],                       "breather"),
    (["tap changer"],                                  "tap_changer"),
    (["thermometer", "temperature"],                   "thermometer"),
    (["buchholz relay"],                               "buchholz_relay"),
    (["marshalling box"],                              "marshalling_box"),
]

_STRUCTURAL_IDS = {"tank_body", "insulator", "primary_terminal", "hv_bushing"}


def _match_component_id(name: str) -> str:
    """Match a BOM item name to a component ID using keyword search."""
    name_lower = name.lower()
    for phrases, comp_id in _NAME_MAP:
        if any(phrase in name_lower for phrase in phrases):
            return comp_id
    return "unknown"


# ------------------------------------------------------------------ #
#  Accessory defaults — used only as fallbacks for missing dimensions  #
# ------------------------------------------------------------------ #

_ACCESSORY_DEFAULTS = {
    "secondary_terminal_box": {
        "feature_type": "extrude",
        "dims": {"width": 120, "depth": 100, "height": 150},
        "mount": {"face": "+x", "offset_y": 0.6},
    },
    "oil_level_indicator": {
        "feature_type": "cylinder",
        "dims": {"diameter": 20, "length": 120},
        "mount": {"face": "+x", "offset_y": 0.4},
    },
    "pressure_release_device": {
        "feature_type": "cylinder",
        "dims": {"diameter": 30, "height": 60},
        "mount": {"zone": "tank_top"},
    },
    "oil_filling_cap": {
        "feature_type": "cylinder",
        "dims": {"diameter": 40, "height": 25},
        "mount": {"zone": "tank_top"},
    },
    "name_plate": {
        "feature_type": "extrude",
        "dims": {"width": 120, "height": 80, "thickness": 1},
        "mount": {"face": "+z", "offset_y": 0.3},
    },
    "earthing_terminal": {
        "feature_type": "cylinder",
        "dims": {"diameter": 15, "length": 30},
        "mount": {"zone": "tank_base"},
    },
    "lifting_lug": {
        "feature_type": "extrude",
        "dims": {"width": 40, "height": 50, "thickness": 8, "hole_dia": 16},
        "mount": {"zone": "tank_top_corners"},
    },
    "n2_valve": {
        "feature_type": "cylinder",
        "dims": {"diameter": 20, "height": 40},
        "mount": {"face": "-z", "offset_y": 0.7},
    },
    "shunting_link": {
        "feature_type": "extrude",
        "dims": {"width": 40, "height": 5, "length": 80},
        "mount": {"zone": "internal"},
    },
    "oil_drain_plug": {
        "feature_type": "cylinder",
        "dims": {"diameter": 20, "height": 25},
        "mount": {"zone": "tank_bottom"},
    },
    "lv_terminal_box": {
        "feature_type": "extrude",
        "dims": {"width": 150, "depth": 120, "height": 100},
        "mount": {"face": "-x", "offset_y": 0.5},
    },
    "conservator": {
        "feature_type": "cylinder",
        "dims": {"diameter": 150, "length": 200},
        "mount": {"zone": "tank_top"},
    },
    "surge_arrester": {
        "feature_type": "cylinder",
        "dims": {"diameter": 30, "height": 200},
        "mount": {"face": "+x", "offset_y": 0.9},
    },
    "fuse": {
        "feature_type": "cylinder",
        "dims": {"diameter": 25, "height": 100},
        "mount": {"zone": "tank_top"},
    },
    "breather": {
        "feature_type": "cylinder",
        "dims": {"diameter": 40, "height": 120},
        "mount": {"face": "-z", "offset_y": 0.8},
    },
    "tap_changer": {
        "feature_type": "cylinder",
        "dims": {"diameter": 80, "height": 100},
        "mount": {"face": "+z", "offset_y": 0.5},
    },
    "thermometer": {
        "feature_type": "cylinder",
        "dims": {"diameter": 20, "height": 60},
        "mount": {"face": "+z", "offset_y": 0.7},
    },
    "buchholz_relay": {
        "feature_type": "cylinder",
        "dims": {"diameter": 60, "height": 80},
        "mount": {"zone": "tank_top"},
    },
    "marshalling_box": {
        "feature_type": "extrude",
        "dims": {"width": 200, "depth": 150, "height": 250},
        "mount": {"face": "-x", "offset_y": 0.4},
    },
}


# ------------------------------------------------------------------ #
#  Public API                                                          #
# ------------------------------------------------------------------ #

def enrich_for_cad(vlm_data: dict) -> dict:
    """
    Transform raw VLM extraction into parametric CAD-ready JSON.

    Only builds the transformer structural assembly when the drawing
    is confirmed as a CT or PT. For non-transformer drawings, only
    VLM-extracted components are used — no hardcoded geometry.
    """
    drawing_info = vlm_data.get("drawing_info", {})
    raw_components = vlm_data.get("components", [])
    dim_map = vlm_data.get("dimension_map", [])

    eq_type = _detect_equipment_type(drawing_info, raw_components)
    key_dims = _extract_key_dimensions(dim_map, vlm_data.get("overall_envelope", {}))

    # Only build transformer structural assembly for confirmed CT/PT
    if eq_type in ("CT", "PT"):
        structural = _build_structural_components(key_dims, eq_type)
        accessories = _enrich_bom_accessories(raw_components, key_dims)
        components = structural + accessories
    else:
        # Non-transformer: build geometry purely from VLM data
        components = _build_generic_components(raw_components)

    windings = _fix_winding_details(vlm_data.get("winding_details", []))

    return {
        "assembly": {
            "name": drawing_info.get("title", "Unknown Assembly"),
            "type": eq_type or "unknown",
            "voltage_class": drawing_info.get("voltage_rating", ""),
            "coordinate_system": {
                "origin": "center of base bottom face",
                "x": "width (left-right in front view)",
                "y": "height (bottom-top)",
                "z": "depth (front-back)",
            },
            "overall_envelope": {
                "total_height": key_dims["total_height"],
                "total_width": max(key_dims["tank_width"], key_dims.get("base_width", 0)),
                "total_depth": max(key_dims["tank_depth"], key_dims.get("base_depth", 0)),
                "units": "mm",
            },
        },
        "drawing_info": drawing_info,
        "views_present": vlm_data.get("views_present", []),
        "components": components,
        "winding_details": windings,
        "dimension_map": dim_map,
    }


# ------------------------------------------------------------------ #
#  Equipment detection                                                 #
# ------------------------------------------------------------------ #

def _detect_equipment_type(info: dict, components: list = None) -> str:
    """
    Detect CT, PT, or None for non-transformer drawings.

    Scans both drawing_info fields and BOM component names
    for transformer-specific signals.
    """
    text = f"{info.get('title', '')} {info.get('equipment_type', '')}".upper()

    # Also scan BOM names for transformer keywords
    if components:
        bom_text = " ".join(c.get("name", "") for c in components).upper()
        text = f"{text} {bom_text}"

    if "CURRENT TRANSFORMER" in text or " CT " in text or text.endswith(" CT"):
        return "CT"
    if "POTENTIAL TRANSFORMER" in text or "VOLTAGE TRANSFORMER" in text or " PT " in text or text.endswith(" PT"):
        return "PT"

    # Check for transformer-specific BOM items (bushing, insulator, tank)
    transformer_signals = ["BUSHING", "INSULATOR", "OIL TANK", "TANK BODY",
                           "PRIMARY WINDING", "SECONDARY WINDING", "TRANSFORMER"]
    if any(sig in text for sig in transformer_signals):
        # Has transformer parts but unknown specific type
        return "CT"  # default to CT for generic transformers with BOM signals

    return None  # Not a transformer


# ------------------------------------------------------------------ #
#  Dimension extraction                                                #
# ------------------------------------------------------------------ #

def _extract_key_dimensions(dim_map: list, envelope: dict) -> dict:
    """Pull key dimensions from VLM data with engineering sanity checks."""
    dims = {
        "total_height": 0, "total_width": 0, "total_depth": 0,
        "tank_width": 0, "tank_depth": 0, "tank_height": 0,
        "base_width": 0, "base_depth": 0, "base_height": 80,
        "insulator_height": 0,
    }

    for d in dim_map:
        desc = d.get("description", "").lower()
        val = _safe_num(d.get("value", 0))
        view = d.get("view", "").lower()

        if "total height" in desc:
            dims["total_height"] = max(dims["total_height"], val)
        elif "tank width" in desc and view == "front":
            dims["tank_width"] = val
        elif "tank width" in desc and view == "side":
            dims["tank_depth"] = val
        elif "tank height" in desc:
            dims["tank_height"] = max(dims["tank_height"], val)
        elif "base width" in desc:
            dims["base_width"] = max(dims["base_width"], val)
        elif "base depth" in desc:
            dims["base_depth"] = max(dims["base_depth"], val)
        elif "bushing" in desc or "insulator" in desc:
            dims["insulator_height"] = max(dims["insulator_height"], val)

    # Fallbacks from envelope
    if not dims["total_height"]:
        dims["total_height"] = _safe_num(envelope.get("total_height", 1325))
    if not dims["total_width"]:
        dims["total_width"] = _safe_num(envelope.get("total_width", 410))
    if not dims["total_depth"]:
        dims["total_depth"] = _safe_num(envelope.get("total_depth", 310))

    # Sanity: tank cross-section should be < 500mm for CT/PT
    if dims["tank_width"] > 500:
        dims["tank_width"] = dims["base_width"] or 310
    if dims["tank_depth"] > 500:
        dims["tank_depth"] = dims["base_depth"] or 310

    dims["tank_width"] = dims["tank_width"] or dims["base_width"] or 310
    dims["tank_depth"] = dims["tank_depth"] or dims["base_depth"] or dims["tank_width"]
    dims["insulator_height"] = dims["insulator_height"] or 550

    # Compute tank_height as a residual to ensure proportions match total
    # total = base + tank + cover(5) + insulator + top_section
    top_section_h = 165  # head(90) + channel(75) for CT; adjusted for PT below
    cover_h = 5
    total = dims["total_height"]

    computed_tank_h = total - dims["base_height"] - cover_h - dims["insulator_height"] - top_section_h
    if computed_tank_h > 100:
        dims["tank_height"] = computed_tank_h
    else:
        dims["tank_height"] = dims["tank_height"] or 410

    # Final sanity: tank_height should never exceed insulator_height for CT/PT
    if dims["tank_height"] > dims["insulator_height"] * 1.2:
        dims["tank_height"] = int(dims["insulator_height"] * 0.75)

    return dims


# ------------------------------------------------------------------ #
#  Structural components (type-aware)                                  #
# ------------------------------------------------------------------ #

def _build_structural_components(dims: dict, eq_type: str) -> list:
    """
    Build the main structural assembly. Common anatomy:
    base → tank → cover → insulator → top section (varies by type).
    """
    components = []
    y = 0

    # --- Base frame ---
    base_h = dims["base_height"]
    components.append(_make_component(
        id="base_frame", name="Base Mounting Frame",
        material="MS Channel 75x40x5mm",
        feature_type="extrude", profile="channel",
        dims={"width": dims["tank_width"], "depth": dims["tank_depth"], "height": base_h},
        y=y,
    ))
    y += base_h

    # --- Tank body ---
    tank_h = dims["tank_height"]
    components.append(_make_component(
        id="tank_body", name="Oil Tank Body",
        material="GI Sheet 3.0mm",
        feature_type="shell", base_feature="extrude",
        dims={"width": dims["tank_width"], "depth": dims["tank_depth"],
              "height": tank_h, "wall_thickness": 3.0},
        y=y,
    ))
    tank_top_y = y + tank_h

    # --- Tank cover ---
    cover_h = 5
    components.append(_make_component(
        id="tank_cover", name="Tank Cover Plate",
        material="GI Sheet 5.0mm",
        feature_type="extrude",
        dims={"width": dims["tank_width"], "depth": dims["tank_depth"], "height": cover_h},
        y=tank_top_y, inferred=True,
    ))
    y = tank_top_y + cover_h

    # --- Insulator / Bushing ---
    ins_h = dims["insulator_height"]
    ins_name = "HV Porcelain Bushing" if eq_type == "PT" else "Porcelain Insulator / Bushing"
    components.append(_make_component(
        id="porcelain_insulator", name=ins_name,
        material="Porcelain (GF grade)",
        feature_type="revolve",
        dims={
            "total_height": ins_h, "bottom_diameter": 160,
            "top_diameter": 80, "body_diameter": 120,
            "shed_count": 6, "shed_diameter": 160,
            "shed_spacing": 75, "shed_thickness": 8, "core_bore": 40,
        },
        y=y,
    ))
    y += ins_h

    # --- Top section (varies by type) ---
    if eq_type == "CT":
        y = _add_ct_top(components, dims, y)
    elif eq_type == "PT":
        y = _add_pt_top(components, dims, y)
    else:
        # Generic: simple terminal cap
        components.append(_make_component(
            id="top_head", name="Top Head",
            material="Cast Aluminum", feature_type="extrude",
            dims={"width": 145, "depth": 145, "height": 90},
            y=y, inferred=True,
        ))

    return components


def _add_ct_top(components: list, dims: dict, y: float) -> float:
    """CT top: head → channel → primary terminals."""
    head_h = 90
    components.append(_make_component(
        id="top_head", name="Top Head / Terminal Cap",
        material="Cast Aluminum", feature_type="extrude",
        dims={"width": 145, "depth": 145, "height": head_h},
        y=y, inferred=True,
    ))
    y += head_h

    ch_h = 75
    components.append(_make_component(
        id="top_channel", name="Top Mounting Channel",
        material="MS Channel 75x40x5mm",
        feature_type="extrude", profile="channel",
        dims={"width": 233, "depth": 40, "height": ch_h},
        y=y,
    ))
    y += ch_h

    components.append({
        "id": "primary_terminals", "name": "Primary Winding Terminals",
        "material": "Cu, Tinned", "quantity": 4,
        "feature_type": "pattern", "unit_feature": "cylinder",
        "dimensions": {"stud_diameter": 16, "head_diameter": 30,
                       "stud_height": 40, "head_height": 10},
        "pattern": {"type": "rectangular", "x_pitch": 90, "z_pitch": 90},
        "position": {"center_x": 0, "base_y": y, "center_z": 0},
        "constraints": ["patterned on top channel"],
        "inferred": True,
    })
    return y


def _add_pt_top(components: list, dims: dict, y: float) -> float:
    """PT top: HV terminal cap → HV terminal stud."""
    cap_h = 60
    components.append(_make_component(
        id="hv_terminal_cap", name="HV Terminal Cap",
        material="Cast Aluminum", feature_type="extrude",
        dims={"width": 120, "depth": 120, "height": cap_h},
        y=y, inferred=True,
    ))
    y += cap_h

    stud_h = 60
    components.append(_make_component(
        id="hv_terminal_stud", name="HV Terminal Stud",
        material="Cu, Tinned", feature_type="cylinder",
        dims={"diameter": 20, "height": stud_h},
        y=y, inferred=True,
    ))
    y += stud_h
    return y


# ------------------------------------------------------------------ #
#  Generic component builder (non-transformer drawings)                #
# ------------------------------------------------------------------ #

def _build_generic_components(raw_components: list) -> list:
    """
    Build geometry purely from VLM-extracted data.
    Used for non-transformer drawings where no structural
    template applies. Each component uses VLM's shape, dimensions,
    and position directly.
    """
    enriched = []
    auto_y = 0  # auto-stacking Y offset for components without positions

    for i, comp in enumerate(raw_components):
        vlm_shape = comp.get("shape", "box").lower()
        vlm_dims = comp.get("dimensions", {})
        vlm_pos = comp.get("position", {})

        feature_type = _SHAPE_TO_FEATURE.get(vlm_shape, "extrude")
        dims = _ensure_minimum_dims(vlm_dims, feature_type)

        # Use VLM position if available, otherwise auto-stack vertically
        by = _safe_num(vlm_pos.get("from_base_y", 0))
        cx = _safe_num(vlm_pos.get("from_center_x", 0))
        cz = _safe_num(vlm_pos.get("from_center_z", 0))

        if by > 0 or cx != 0 or cz != 0:
            position = {"center_x": cx, "base_y": by, "center_z": cz}
        else:
            position = {"center_x": 0, "base_y": auto_y, "center_z": 0}
            h = dims.get("height", dims.get("length", dims.get("total_height", 50)))
            auto_y += h

        enriched.append({
            "id": f"part_{i + 1}",
            "sr_no": comp.get("sr_no", i + 1),
            "name": comp.get("name", f"Part {i + 1}"),
            "material": comp.get("material", "Steel"),
            "quantity": comp.get("quantity", 1),
            "feature_type": feature_type,
            "dimensions": dims,
            "position": position,
            "constraints": [],
            "inferred": False,
        })

    return enriched


# ------------------------------------------------------------------ #
#  BOM accessory enrichment (fully dynamic)                            #
# ------------------------------------------------------------------ #

def _enrich_bom_accessories(raw_components: list, dims: dict) -> list:
    """
    Enrich BOM items with CAD features and positions.

    Dynamic behavior:
    - Known components get template defaults merged with VLM data
    - Unknown components are PRESERVED with VLM-extracted data
    - VLM dimensions always take priority over template defaults
    """
    enriched = []
    tank_base_y = dims["base_height"]
    tank_h = dims["tank_height"]
    tank_w = dims["tank_width"]
    tank_d = dims["tank_depth"]
    unknown_idx = 0

    for comp in raw_components:
        comp_id = _match_component_id(comp.get("name", ""))

        # Skip structural items (already built in structural pass)
        if comp_id in _STRUCTURAL_IDS:
            continue

        vlm_dims = comp.get("dimensions", {})
        vlm_shape = comp.get("shape", "custom").lower()
        vlm_pos = comp.get("position", {})

        if comp_id != "unknown":
            # --- Known accessory: merge VLM data with template defaults ---
            template = _ACCESSORY_DEFAULTS.get(comp_id, {})
            feature_type = template.get("feature_type", _SHAPE_TO_FEATURE.get(vlm_shape, "extrude"))
            merged_dims = _merge_dims(template.get("dims", {}), vlm_dims)
            position = _calc_position(
                template.get("mount", {}), tank_base_y, tank_h, tank_w, tank_d,
            )
        else:
            # --- Unknown component: use VLM data directly ---
            unknown_idx += 1
            comp_id = f"component_{unknown_idx}"
            feature_type = _SHAPE_TO_FEATURE.get(vlm_shape, "extrude")
            merged_dims = _ensure_minimum_dims(vlm_dims, feature_type)
            position = _position_from_vlm(vlm_pos, tank_base_y, tank_h, tank_w, tank_d)

        entry = {
            "id": comp_id,
            "sr_no": comp.get("sr_no", 0),
            "name": comp.get("name", f"Unknown Part {unknown_idx}"),
            "material": comp.get("material", "Steel"),
            "quantity": comp.get("quantity", 1),
            "feature_type": feature_type,
            "dimensions": merged_dims,
            "position": position,
            "constraints": [],
            "inferred": comp_id.startswith("component_"),
            "notes": comp.get("notes", "")[:100],
        }

        enriched.append(entry)

    return enriched


def _merge_dims(template_dims: dict, vlm_dims: dict) -> dict:
    """
    Merge VLM-extracted dimensions with template defaults.
    VLM values take priority when non-zero.
    """
    merged = copy.deepcopy(template_dims)
    for key, val in vlm_dims.items():
        num = _safe_num(val)
        if num > 0:
            merged[key] = num
    return merged


def _ensure_minimum_dims(vlm_dims: dict, feature_type: str) -> dict:
    """
    Ensure unknown components have minimum viable dimensions
    so they render as visible geometry.
    """
    dims = {}
    for key, val in vlm_dims.items():
        num = _safe_num(val)
        if num > 0:
            dims[key] = num

    if feature_type == "cylinder":
        dims.setdefault("diameter", dims.get("outer_diameter", 30))
        dims.setdefault("height", dims.get("length", 50))
    else:
        dims.setdefault("width", 50)
        dims.setdefault("depth", 50)
        dims.setdefault("height", 50)

    return dims


def _position_from_vlm(vlm_pos: dict, tank_y: float, tank_h: float,
                       tank_w: float, tank_d: float) -> dict:
    """
    Convert VLM position data to CAD position.
    Falls back to center of tank if VLM position is empty.
    """
    by = _safe_num(vlm_pos.get("from_base_y", 0))
    cx = _safe_num(vlm_pos.get("from_center_x", 0))
    cz = _safe_num(vlm_pos.get("from_center_z", 0))

    if by > 0 or cx != 0 or cz != 0:
        return {"center_x": cx, "base_y": by, "center_z": cz}

    # Fallback: place on the side of the tank, mid-height
    return {"center_x": tank_w / 2, "base_y": tank_y + tank_h * 0.5, "center_z": 0}


def _calc_position(mount: dict, tank_y: float, tank_h: float,
                   tank_w: float, tank_d: float) -> dict:
    """Calculate XYZ position from a mount specification."""
    zone = mount.get("zone", "")
    face = mount.get("face", "")
    offset_y = mount.get("offset_y", 0.5)

    if zone == "tank_top":
        return {"center_x": 0, "base_y": tank_y + tank_h, "center_z": 0}
    if zone == "tank_bottom":
        return {"center_x": 0, "base_y": tank_y, "center_z": 0}
    if zone == "tank_base":
        return {"center_x": 0, "base_y": tank_y + 10, "center_z": 0}
    if zone == "tank_top_corners":
        return {"base_y": tank_y + tank_h, "pattern": "corners"}
    if zone == "internal":
        return {"center_x": 0, "base_y": tank_y + tank_h * 0.5, "center_z": 0}

    y_pos = tank_y + tank_h * offset_y
    if face == "+x":
        return {"center_x": tank_w / 2, "base_y": y_pos, "center_z": 0}
    if face == "-x":
        return {"center_x": -tank_w / 2, "base_y": y_pos, "center_z": 0}
    if face == "+z":
        return {"center_x": 0, "base_y": y_pos, "center_z": tank_d / 2}
    if face == "-z":
        return {"center_x": 0, "base_y": y_pos, "center_z": -tank_d / 2}

    return {"center_x": 0, "base_y": tank_y + tank_h / 2, "center_z": 0}


# ------------------------------------------------------------------ #
#  Winding corrections                                                 #
# ------------------------------------------------------------------ #

def _fix_winding_details(windings: list) -> list:
    """Fix common VLM misreadings in winding specifications."""
    fixed = []
    for w in windings:
        entry = dict(w)
        spec = entry.get("wire_spec", "")

        if "650" in spec and "secondary" in entry.get("type", "").lower():
            entry["wire_spec"] = spec.replace("650", "0.65")
            entry["_corrected"] = "650 sqmm -> 0.65 sqmm (20 SWG)"

        fixed.append(entry)
    return fixed


# ------------------------------------------------------------------ #
#  Helpers                                                             #
# ------------------------------------------------------------------ #

def _make_component(*, id: str, name: str, material: str,
                    feature_type: str, dims: dict, y: float,
                    constraints: list = None, inferred: bool = False,
                    profile: str = None, base_feature: str = None) -> dict:
    """Build a standardized structural component dict."""
    comp = {
        "id": id,
        "name": name,
        "material": material,
        "quantity": 1,
        "feature_type": feature_type,
        "dimensions": dims,
        "position": {"center_x": 0, "base_y": y, "center_z": 0},
        "constraints": constraints or [],
        "inferred": inferred,
    }
    if profile:
        comp["profile"] = profile
    if base_feature:
        comp["base_feature"] = base_feature
    return comp


def _safe_num(val) -> float:
    """Convert any value to float safely."""
    if isinstance(val, (int, float)):
        return float(val)
    if isinstance(val, str):
        m = re.search(r'[\d.]+', val)
        return float(m.group()) if m else 0.0
    return 0.0
