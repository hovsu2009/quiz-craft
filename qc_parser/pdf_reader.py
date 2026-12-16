import os
import base64

try:
    import fitz  # PyMuPDF
except ImportError:
    fitz = None


def parse_pdf(file_bytes: bytes, filename: str = "") -> dict:
    if fitz is None:
        raise RuntimeError("Chưa cài thư viện PyMuPDF. Hãy chạy: pip install pymupdf")

    doc = fitz.open(stream=file_bytes, filetype="pdf")
    inline_images, img_seq, pages_text = {}, 0, []

    for page in doc:
        pw, ph = page.rect.width or 595, page.rect.height or 842
        items = []  # (y_center, x0, text)

        for block in page.get_text("dict").get("blocks", []):
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                x0, y0, x1, y1 = line.get("bbox", (0, 0, 0, 0))
                if y0 < ph * 0.05 or y1 > ph * 0.95:  # Bỏ header/footer số trang
                    continue
                txt = "".join(span.get("text", "") for span in line.get("spans", [])).strip()
                if txt:
                    items.append(((y0 + y1) * 0.5, x0, txt))

        seen_xrefs = set()
        for img_info in page.get_images(full=True):
            xref = img_info[0]
            if xref in seen_xrefs:
                continue
            seen_xrefs.add(xref)
            rects = page.get_image_rects(xref)
            if not rects:
                continue
            r = rects[0]
            rw, rh = r.width, r.height
            # Lọc bỏ logo mép trang, kẻ ngang mỏng và watermark nền phủ khổ lớn
            if rw < 30 or rh < 26 or rw / max(rh, 1) > 8 or rh / max(rw, 1) > 8:
                continue
            if rw > pw * 0.82 or rh > ph * 0.62:
                continue
            if r.y0 < ph * 0.06 or r.y1 > ph * 0.94:
                continue

            img_dict = doc.extract_image(xref)
            raw_bytes = img_dict.get("image")
            ext = img_dict.get("ext", "png")
            if raw_bytes and len(raw_bytes) > 350:
                img_seq += 1
                tok = f"[[IMG_{img_seq}]]"
                inline_images[tok] = f"data:image/{ext};base64,{base64.b64encode(raw_bytes).decode('ascii')}"
                items.append(((r.y0 + r.y1) * 0.5, r.x0, f" {tok} "))

        items.sort(key=lambda it: (round(it[0] / 8.0), it[1]))
        cur_y, row_buf, page_lines = None, [], []
        for y, x, s in items:
            if cur_y is None or abs(y - cur_y) <= 8:
                row_buf.append((x, s))
                cur_y = y if cur_y is None else cur_y
            else:
                row_buf.sort(key=lambda t: t[0])
                page_lines.append("  ".join(t[1] for t in row_buf).strip())
                row_buf, cur_y = [(x, s)], y
        if row_buf:
            row_buf.sort(key=lambda t: t[0])
            page_lines.append("  ".join(t[1] for t in row_buf).strip())

        if page_lines:
            pages_text.append("\n".join(page_lines))

    return {
        "text": "\n".join(pages_text),
        "inline_images": inline_images,
        "title": os.path.splitext(os.path.basename(filename))[0]
    }
