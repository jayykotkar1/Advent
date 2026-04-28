"""
Parses Purchase Order documents and generates scaled BOM Excel output.
"""

import re
from typing import Dict, List

PO_PATTERNS = {
    "order_number": r"(?:P\.?O\.?\s*(?:NO|NUMBER|#)[.:\s]*)([\w\-\/]+)",
    "quantity": r"(?:QTY|QUANTITY|NOS|NOS\.)[.:\s]*(\d+)",
    "unit_price": r"(?:UNIT\s*(?:PRICE|RATE)|RATE)[.:\s]*(?:RS\.?|INR|₹)?\s*([\d,]+(?:\.\d{2})?)",
    "total_value": r"(?:TOTAL|GRAND\s*TOTAL|AMOUNT)[.:\s]*(?:RS\.?|INR|₹)?\s*([\d,]+(?:\.\d{2})?)",
    "delivery_days": r"(?:DELIVERY|DELIVERY\s*PERIOD)[.:\s]*(\d+)\s*(?:DAYS|WEEKS)",
    "warranty_months": r"(?:WARRANTY|GUARANTEE)[.:\s]*(\d+)\s*(?:MONTHS|YEARS)",
}

TRANSFORMER_ITEM_PATTERN = re.compile(
    r"(\d+(?:\.\d+)?\s*(?:KVA|MVA|KV))[^\n]*"
    r"(?:CT|PT|CURRENT\s*TRANSFORMER|POTENTIAL\s*TRANSFORMER|POWER\s*TRANSFORMER)",
    re.IGNORECASE,
)

GST_PATTERN = re.compile(r"(?:GST|IGST|CGST|SGST)[.:\s]*(\d+(?:\.\d+)?)\s*%", re.IGNORECASE)


def parse_po(raw_text: str, tables: List[Dict] = None) -> Dict:
    upper = (raw_text or "").upper()
    result = {
        "order_number": None,
        "items": [],
        "total_value": None,
        "gst_percent": 18,
        "delivery_days": None,
        "warranty_months": 12,
        "raw_extractions": {},
    }

    for field, pattern in PO_PATTERNS.items():
        match = re.search(pattern, upper)
        if match:
            val = match.group(1).replace(",", "")
            try:
                result[field] = float(val) if "." in val else int(val)
            except ValueError:
                result[field] = val
            result["raw_extractions"][field] = match.group(0)

    gst_match = GST_PATTERN.search(raw_text or "")
    if gst_match:
        result["gst_percent"] = float(gst_match.group(1))

    for match in TRANSFORMER_ITEM_PATTERN.finditer(raw_text or ""):
        item_text = match.group(0)
        qty_match = re.search(r"(\d+)\s*(?:NOS|QTY|PCS|UNITS)", item_text.upper())
        price_match = re.search(r"(?:RS\.?|INR|₹)\s*([\d,]+)", item_text)
        result["items"].append({
            "description": item_text.strip()[:120],
            "quantity": int(qty_match.group(1)) if qty_match else result.get("quantity", 1),
            "unit_price": float(price_match.group(1).replace(",", "")) if price_match else None,
            "amount": None,
        })

    if tables:
        for table in tables:
            result["items"].extend(_extract_items_from_table(table))

    for item in result["items"]:
        if item.get("unit_price") and item.get("quantity"):
            item["amount"] = item["unit_price"] * item["quantity"]

    return result


def _extract_items_from_table(table: Dict) -> List[Dict]:
    items = []
    headers = [str(h).upper() for h in table.get("headers", [])]

    desc_col = next((i for i, h in enumerate(headers) if "DESC" in h or "ITEM" in h or "PRODUCT" in h), 0)
    qty_col = next((i for i, h in enumerate(headers) if "QTY" in h or "QUANTITY" in h), None)
    price_col = next((i for i, h in enumerate(headers) if "PRICE" in h or "RATE" in h or "UNIT" in h), None)

    for row in table.get("rows", []):
        if len(row) < 2:
            continue
        desc = str(row[desc_col]).strip() if desc_col < len(row) else ""
        if not desc or len(desc) < 5:
            continue

        qty = None
        if qty_col is not None and qty_col < len(row):
            try:
                qty = int(re.sub(r"[^\d]", "", str(row[qty_col])) or 0)
            except Exception:
                pass

        price = None
        if price_col is not None and price_col < len(row):
            try:
                price = float(re.sub(r"[^\d.]", "", str(row[price_col])) or 0)
            except Exception:
                pass

        if any(kw in desc.upper() for kw in ["TRANSFORMER", "CT", "PT", "KVA", "KV"]):
            items.append({"description": desc, "quantity": qty, "unit_price": price, "amount": None})

    return items


def generate_bom_excel(unit_bom: Dict, quantity: int, output_path: str) -> str:
    import openpyxl
    from openpyxl.styles import Font, Alignment, PatternFill

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "BOM"

    header_fill = PatternFill(start_color="1a1f3a", end_color="1a1f3a", fill_type="solid")
    header_font = Font(color="00d9ff", bold=True)

    headers = ["#", "Category", "Material", "Unit", "Qty/Unit", f"Total Qty (x{quantity})", "Unit Price Rs", "Total Rs"]
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")

    materials = unit_bom.get("materials", [])
    for row_idx, mat in enumerate(materials, 2):
        unit_qty = mat.get("quantity", 0)
        total_qty = round(unit_qty * quantity, 4)
        unit_price = mat.get("unit_price", 0)
        ws.cell(row=row_idx, column=1, value=row_idx - 1)
        ws.cell(row=row_idx, column=2, value=mat.get("category", ""))
        ws.cell(row=row_idx, column=3, value=mat.get("material_name", ""))
        ws.cell(row=row_idx, column=4, value=mat.get("unit", ""))
        ws.cell(row=row_idx, column=5, value=unit_qty)
        ws.cell(row=row_idx, column=6, value=total_qty)
        ws.cell(row=row_idx, column=7, value=unit_price)
        ws.cell(row=row_idx, column=8, value=round(total_qty * unit_price, 2))

    last = len(materials) + 2
    ws.cell(row=last, column=2, value="TOTAL").font = Font(bold=True)
    ws.cell(row=last, column=8, value=f"=SUM(H2:H{last-1})").font = Font(bold=True)
    ws.column_dimensions["C"].width = 40

    wb.save(output_path)
    return output_path
