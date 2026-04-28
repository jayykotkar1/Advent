from typing import Dict, List

def _norm_cell(value):
    return '' if value is None else str(value).strip()

def _from_rows(rows):
    tables = []
    for rowset in rows:
        clean_rows = [[_norm_cell(c) for c in row] for row in rowset if row]
        if not clean_rows:
            continue
        tables.append({'headers': clean_rows[0], 'rows': clean_rows[1:] if len(clean_rows) > 1 else [], 'raw_text': '\n'.join(' | '.join(r) for r in clean_rows)})
    return tables

def extract_tables(pdf_path: str, page_number: int) -> List[Dict]:
    try:
        import camelot
        for flavor in ('lattice', 'stream'):
            try:
                found = camelot.read_pdf(pdf_path, pages=str(page_number), flavor=flavor)
                if found and len(found) > 0:
                    return _from_rows([t.df.values.tolist() for t in found])
            except Exception:
                continue
    except Exception:
        pass
    try:
        import pdfplumber
        with pdfplumber.open(pdf_path) as pdf:
            if 1 <= page_number <= len(pdf.pages):
                return _from_rows(pdf.pages[page_number - 1].extract_tables() or [])
    except Exception:
        pass
    return []
