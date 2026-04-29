"""
PDF to Image converter utility.
Converts PDF pages to images for OCR processing.
"""

import os
import tempfile


def pdf_to_images(pdf_path: str, dpi: int = 300) -> list[str]:
    """
    Convert each page of a PDF to a PNG image.
    Returns list of temporary image file paths.
    """
    try:
        from pdf2image import convert_from_path
    except ImportError:
        raise RuntimeError(
            "pdf2image is not installed. Install it with: pip install pdf2image\n"
            "Also requires poppler-utils: sudo apt install poppler-utils"
        )

    images = convert_from_path(pdf_path, dpi=dpi)
    image_paths = []

    for i, img in enumerate(images):
        temp_path = os.path.join(
            tempfile.gettempdir(),
            f"pdf_page_{i}_{os.path.basename(pdf_path)}.png",
        )
        img.save(temp_path, "PNG")
        image_paths.append(temp_path)

    return image_paths
