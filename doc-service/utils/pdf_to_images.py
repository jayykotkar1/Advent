import tempfile, os
from typing import List

def pdf_to_images(pdf_path: str) -> List[str]:
    from pdf2image import convert_from_path
    images = convert_from_path(pdf_path, dpi=200)
    out_paths = []
    for idx, image in enumerate(images, 1):
        fd, out = tempfile.mkstemp(prefix=f'docsvc_{idx}_', suffix='.png')
        os.close(fd)
        image.save(out, 'PNG')
        out_paths.append(out)
    return out_paths
