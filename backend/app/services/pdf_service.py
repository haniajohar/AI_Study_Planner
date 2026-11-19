import io
from typing import Optional

def extract_text_from_pdf_bytes(pdf_bytes: bytes) -> str:
    """
    Extracts plain text from raw PDF bytes using pypdf.
    """
    try:
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(pdf_bytes))
        extracted_text = []
        for i, page in enumerate(reader.pages):
            text = page.extract_text()
            if text:
                extracted_text.append(f"--- Page {i+1} ---\n" + text)
        return "\n\n".join(extracted_text)
    except Exception as e:
        print(f"Error extracting PDF text with pypdf: {e}")
        # Fallback to UTF-8 decoding if text was uploaded
        try:
            return pdf_bytes.decode("utf-8", errors="ignore")
        except Exception:
            return ""
