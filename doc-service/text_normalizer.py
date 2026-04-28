import re


def normalize_transformer_text(raw: str) -> str:
    text = (raw or "").replace("\x0c", " ").replace("\x00", " ")
    for pattern, repl in [
        (r"\bK\.V\.A\b|\bKVA\b|\bkva\b", "kVA"),
        (r"\bKV\b|\bKv\b|\bk\.V\b", "kV"),
        (r"\bC\.T\.\b|\bCt\b", "CT"),
        (r"\bP\.T\.\b|\bPt\b", "PT"),
    ]:
        text = re.sub(pattern, repl, text)
    return re.sub(r" {3,}", " ", text).strip()
