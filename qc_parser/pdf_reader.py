"""PDF reader using PyMuPDF with coordinate-aware spacing and answer styling."""
from __future__ import annotations

import os
import re
import base64
from typing import Any

try:
    import fitz  # PyMuPDF
except ImportError:  # pragma: no cover
    fitz = None

_MARKERS = "*★☆✱✦✓✔☑"


def _rgb_from_int(value: int):
    value = int(value or 0)
    return ((value >> 16) & 255, (value >> 8) & 255, value & 255)


def _is_distinct_color(value: int) -> bool:
    r, g, b = _rgb_from_int(value)
    mx, mn = max(r, g, b), min(r, g, b)
    if mx < 72 or mn > 245:
        return False
    return (mx - mn) / max(mx, 1) >= 0.24


def _span_style_tag(span: dict, underline: bool = False) -> str:
    color = int(span.get("color", 0) or 0)
    flags = int(span.get("flags", 0) or 0)
    colorful = _is_distinct_color(color)
    bold = bool(flags & 16)
    italic = bool(flags & 2)
    if not (underline or colorful or bold or italic):
        return ""
    sig = f"#{color:06X}|u:{int(underline)}|h:0|b:{int(bold)}|i:{int(italic)}"
    return f"[[RUNSTYLE:{int(underline)}:0:{int(underline or colorful)}:{sig}]]"


def _span_has_underline(span: dict, drawings: list[dict]) -> bool:
    bbox = span.get("bbox") or (0, 0, 0, 0)
    x0, y0, x1, y1 = map(float, bbox)
    width = x1 - x0
    if width < 8:
        return False
    size = float(span.get("size") or max(8, y1 - y0))
    low = y1 - max(1.2, size * 0.22)
    high = y1 + max(1.8, size * 0.10)
    min_len = max(6.0, width * 0.32)
    for drawing in drawings:
        for item in drawing.get("items", []):
            if not item or item[0] != "l" or len(item) < 3:
                continue
            p1, p2 = item[1], item[2]
            if abs(float(p1.y) - float(p2.y)) > 1.15:
                continue
            line_y = (float(p1.y) + float(p2.y)) * 0.5
            if line_y < low or line_y > high:
                continue
            lx0, lx1 = sorted((float(p1.x), float(p2.x)))
            overlap = max(0.0, min(x1, lx1) - max(x0, lx0))
            if overlap >= min_len:
                return True
    return False


def _join_span_items(spans: list[dict]) -> str:
    """Join span fragments without inserting spaces between individual glyphs."""
    ordered = sorted(spans, key=lambda s: float((s.get("bbox") or (0, 0, 0, 0))[0]))
    out = ""
    prev = None
    for span in ordered:
        text = str(span.get("text") or "")
        if not text:
            continue
        bbox = span.get("bbox") or (0, 0, 0, 0)
        x0, x1 = float(bbox[0]), float(bbox[2])
        size = float(span.get("size") or 11)
        if prev is not None:
            prev_text = str(prev.get("text") or "")
            prev_bbox = prev.get("bbox") or (0, 0, 0, 0)
            gap = x0 - float(prev_bbox[2])
            fs = max(size, float(prev.get("size") or size))
            # PDF fonts sometimes split Vietnamese into single-character spans.
            # Raise the threshold for tiny fragments to avoid "M ộ t m ẫ u".
            prev_raw = prev_text.split(" [[RUNSTYLE:", 1)[0].strip()
            cur_raw = text.split(" [[RUNSTYLE:", 1)[0].strip()
            short_fragments = len(prev_raw) <= 2 and len(cur_raw) <= 2
            threshold = max(1.4, min(5.8, fs * (0.34 if short_fragments else 0.19)))
            explicit = prev_text.endswith((" ", "\t")) or text.startswith((" ", "\t"))
            if not explicit and gap > threshold and not out.endswith(" "):
                out += " "
        out += text
        tag = span.get("_qc_style_tag", "")
        if tag:
            out += " " + tag
        prev = span
    return re.sub(r"[ \t]{2,}", " ", out).strip()


def parse_pdf(file_bytes: bytes, filename: str = "") -> dict:
    if fitz is None:
        raise RuntimeError("Chưa cài thư viện PyMuPDF. Hãy chạy: pip install pymupdf")

    doc = fitz.open(stream=file_bytes, filetype="pdf")
    inline_images: dict[str, str] = {}
    img_seq = 0
    pages_text = []

    for page in doc:
        page_rect = page.rect
        pw, ph = float(page_rect.width or 595), float(page_rect.height or 842)
        drawings = page.get_drawings()
        positioned = []  # y-center, x0, x1, text, font size
        # Raw character boxes preserve the difference between a real word-space
        # and the narrow fake spaces PyMuPDF may insert between letter-spaced glyphs.
        raw_page = page.get_text("rawdict", flags=fitz.TEXT_PRESERVE_WHITESPACE)
        for block in raw_page.get("blocks", []):
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                bbox = line.get("bbox") or (0, 0, 0, 0)
                lx0, ly0, lx1, ly1 = map(float, bbox)
                if ly0 < ph * 0.045 or ly1 > ph * 0.955:
                    continue
                chars = []
                for span_no, span in enumerate(line.get("spans", [])):
                    span_bbox = span.get("bbox") or bbox
                    sx0, sy0, sx1, sy1 = map(float, span_bbox)
                    span_size = float(span.get("size") or max(8, sy1 - sy0))
                    underline = _span_has_underline(span, drawings)
                    style_tag = _span_style_tag(span, underline)
                    raw_chars = list(span.get("chars") or [])
                    if not raw_chars and span.get("text"):
                        # Fallback for unusual PDFs without char-level records.
                        raw_chars = [{"c": c, "bbox": span_bbox} for c in str(span.get("text") or "")]

                    # Some PDF generators encode letter tracking as a narrow
                    # whitespace glyph after almost every character. Detect that
                    # pattern per span and discard isolated tracking spaces while
                    # preserving real word boundaries (often represented by a
                    # pair: tracking-space + actual space).
                    visible_count = sum(1 for ch in raw_chars if not str(ch.get("c") or "").isspace())
                    space_count = sum(1 for ch in raw_chars if str(ch.get("c") or "").isspace())
                    tracking_like = visible_count >= 8 and space_count >= max(5, visible_count * 0.34)

                    for ci, char in enumerate(raw_chars):
                        value = str(char.get("c") or "")
                        if not value:
                            continue
                        cb = char.get("bbox") or span_bbox
                        cx0, cy0, cx1, cy1 = map(float, cb)
                        if value.isspace():
                            prev_space = ci > 0 and str(raw_chars[ci - 1].get("c") or "").isspace()
                            next_space = ci + 1 < len(raw_chars) and str(raw_chars[ci + 1].get("c") or "").isspace()
                            narrow = (cx1 - cx0) <= max(1.1, span_size * 0.24)
                            isolated_tracking_space = tracking_like and not prev_space and not next_space and (cx1 - cx0) <= span_size * 0.48
                            if narrow or isolated_tracking_space:
                                continue
                        chars.append({
                            "x0": cx0, "x1": cx1,
                            "y": (cy0 + cy1) * 0.5,
                            "text": value,
                            "size": span_size,
                            "span": span_no,
                            "style": style_tag if ci == len(raw_chars) - 1 else "",
                        })
                if not chars:
                    continue
                chars.sort(key=lambda c: c["x0"])
                line_text = ""
                prev_char = None
                for char in chars:
                    value = char["text"]
                    if value.isspace():
                        if line_text and not line_text.endswith(" "):
                            line_text += " "
                        prev_char = char
                        continue
                    if prev_char is not None and not prev_char["text"].isspace():
                        gap = char["x0"] - prev_char["x1"]
                        fs = max(char["size"], prev_char["size"])
                        if gap > max(1.1, fs * 0.34) and line_text and not line_text.endswith(" "):
                            line_text += " "
                    line_text += value
                    if char["style"]:
                        line_text += " " + char["style"]
                    prev_char = char
                line_text = re.sub(r"[ \t]{2,}", " ", line_text).strip()
                if line_text:
                    positioned.append(((ly0 + ly1) * 0.5, lx0, lx1, line_text, max(c["size"] for c in chars)))

        # Extract embedded images. Use every placement of an image xref instead
        # of only the first occurrence on a page.
        seen_placements = set()
        for img_info in page.get_images(full=True):
            xref = img_info[0]
            raw_info = doc.extract_image(xref)
            raw_bytes = raw_info.get("image") if raw_info else None
            if not raw_bytes or len(raw_bytes) < 350:
                continue
            ext = raw_info.get("ext", "png")
            mime = "image/png" if ext == "png" else ("image/jpeg" if ext in ("jpg", "jpeg") else f"image/{ext}")
            data_url = f"data:{mime};base64,{base64.b64encode(raw_bytes).decode('ascii')}"
            for rect in page.get_image_rects(xref):
                key = (xref, round(rect.x0, 1), round(rect.y0, 1), round(rect.x1, 1), round(rect.y1, 1))
                if key in seen_placements:
                    continue
                seen_placements.add(key)
                rw, rh = float(rect.width), float(rect.height)
                if rw < 30 or rh < 26 or rw / max(rh, 1) > 8 or rh / max(rw, 1) > 8:
                    continue
                if rw > pw * 0.84 or rh > min(ph * 0.21, 185.0) or rect.y0 < ph * 0.05 or rect.y1 > ph * 0.95:
                    continue
                img_seq += 1
                token = f"[[IMG_{img_seq}]]"
                inline_images[token] = data_url
                positioned.append(((rect.y0 + rect.y1) * 0.5, float(rect.x0), float(rect.x1), f" {token} ", 12.0))

        mid_x = pw * 0.5
        left_col = [it for it in positioned if it[2] <= mid_x + 12]
        right_col = [it for it in positioned if it[1] >= mid_x - 12]
        two_col = len(left_col) >= 4 and len(right_col) >= 4 and (len(left_col) + len(right_col)) >= int(len(positioned) * 0.82)
        ordered_groups = (
            [sorted(left_col, key=lambda it: (it[0], it[1])), sorted(right_col, key=lambda it: (it[0], it[1]))]
            if two_col
            else [sorted(positioned, key=lambda it: (it[0], it[1]))]
        )
        rows: list[dict[str, Any]] = []
        for grp in ordered_groups:
            for y, x0, x1, text, size in grp:
                row = rows[-1] if rows else None
                is_math_frag = len(text.strip()) <= 4
                tolerance = max(6.5 if is_math_frag else 3.2, min(11.0 if is_math_frag else 7.0, size * (0.72 if is_math_frag else 0.42)))
                if row is None or abs(y - row["y"]) > tolerance or (two_col and row.get("_grp") is not grp):
                    row = {"y": y, "items": [], "_grp": grp}
                    rows.append(row)
                row["items"].append((x0, x1, text, size))

        page_lines = []
        for row in rows:
            row_items = sorted(row["items"], key=lambda it: it[0])
            line = ""
            prev = None
            for x0, x1, text, size in row_items:
                if prev is not None:
                    px0, px1, prev_text, prev_size = prev
                    gap = x0 - px1
                    fs = max(size, prev_size)
                    prev_raw = prev_text.split(" [[RUNSTYLE:", 1)[0].strip()
                    cur_raw = text.split(" [[RUNSTYLE:", 1)[0].strip()
                    short_fragments = len(prev_raw) <= 2 and len(cur_raw) <= 2
                    threshold = max(1.4, min(6.0, fs * (0.34 if short_fragments else 0.20)))
                    if gap > threshold and not line.endswith(" ") and not text.startswith(" "):
                        line += " "
                line += text
                prev = (x0, x1, text, size)
            line = re.sub(r"[ \t]{2,}", " ", line).strip()
            if line:
                page_lines.append(line)

        if page_lines:
            pages_text.append("\n".join(page_lines))

    doc.close()
    return {
        "text": "\n".join(pages_text),
        "inline_images": inline_images,
        "title": os.path.splitext(os.path.basename(filename))[0],
    }
