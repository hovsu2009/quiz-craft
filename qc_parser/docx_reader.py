"""DOCX reader for Quiz Craft's offline importer.

Extracts text, inline images, automatic A/B/C/D numbering, and answer styling
(color, highlight, underline, bold/italic when distinctive). The style metadata
is emitted as compact parser tags and removed by exam_splitter before display.
"""
from __future__ import annotations

import os
import re
import base64
import zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict
from io import BytesIO

_BASE = "{http://schemas." + "openxmlformats.org/"
W_NS = _BASE + "wordprocessingml/2006/main}"
M_NS = _BASE + "officeDocument/2006/math}"
A_NS = _BASE + "drawingml/2006/main}"
R_NS = _BASE + "officeDocument/2006/relationships}"

_MARKER_CHARS = "*★☆✱✦✓✔☑"
_OPTION_RE = re.compile(rf"(?:^|\n|\t|\s{{2,}})([{re.escape(_MARKER_CHARS)}]\s*)?([A-D])\s*([{re.escape(_MARKER_CHARS)}]?)\s*[.)]\s*([{re.escape(_MARKER_CHARS)}]?)")


def _val(node, name: str, default=None):
    if node is None:
        return default
    return node.get(f"{W_NS}{name}") or default


def _is_colorful(hex_value: str) -> bool:
    value = re.sub(r"[^0-9A-Fa-f]", "", str(hex_value or ""))
    if len(value) != 6:
        return False
    r, g, b = (int(value[i:i + 2], 16) for i in (0, 2, 4))
    mx, mn = max(r, g, b), min(r, g, b)
    if mx < 72 or mn > 245:
        return False
    saturation = (mx - mn) / max(mx, 1)
    return saturation >= 0.24


def _rpr_meta(rpr):
    """Return only formatting properties explicitly present in this rPr."""
    if rpr is None:
        return {}
    out = {}
    color = rpr.find(f"{W_NS}color")
    if color is not None:
        raw = str(_val(color, "val", "auto")).upper()
        if raw not in ("AUTO", "000000", "00000000"):
            out["color"] = raw
    underline = rpr.find(f"{W_NS}u")
    if underline is not None:
        out["underline"] = str(_val(underline, "val", "single")).lower() != "none"
    highlight = rpr.find(f"{W_NS}highlight")
    if highlight is not None:
        out["highlight"] = str(_val(highlight, "val", "none")).lower() != "none"
    shading = rpr.find(f"{W_NS}shd")
    if shading is not None:
        fill = str(_val(shading, "fill", "")).upper()
        if fill and fill not in ("AUTO", "FFFFFF", "FFFFFF00", "000000"):
            out["shading"] = fill
    for prop in ("b", "i"):
        node = rpr.find(f"{W_NS}{prop}")
        if node is not None:
            out[prop] = str(_val(node, "val", "1")).lower() not in ("0", "false", "off", "none")
    return out


def _merge_style_chain(style_id: str, style_defs: dict, seen=None) -> dict:
    if not style_id or style_id not in style_defs:
        return {}
    seen = seen or set()
    if style_id in seen or len(seen) > 12:
        return {}
    seen.add(style_id)
    base_id, props = style_defs[style_id]
    merged = _merge_style_chain(base_id, style_defs, seen)
    merged.update(props)
    return merged


def _meta_from_props(props: dict) -> dict:
    color = str(props.get("color") or "DEFAULT").upper()
    shading = props.get("shading")
    has_u = bool(props.get("underline"))
    has_hl = bool(props.get("highlight") or shading)
    colorful = _is_colorful(color) or _is_colorful(shading or "")
    bold = bool(props.get("b"))
    italic = bool(props.get("i"))
    sig = f"{color}|u:{int(has_u)}|h:{int(has_hl)}|b:{int(bold)}|i:{int(italic)}"
    if sig == "DEFAULT|u:0|h:0|b:0|i:0":
        sig = "DEFAULT|u:0|h:0"
    return {
        "marked": has_u or has_hl or colorful,
        "hasU": has_u,
        "hasHl": has_hl,
        "sig": sig,
    }


def omml_to_text(node) -> str:
    if node is None:
        return ""
    tag = node.tag
    if tag == f"{M_NS}t":
        return node.text or ""
    if tag == f"{M_NS}f":
        num = omml_to_text(node.find(f"{M_NS}num")).strip()
        den = omml_to_text(node.find(f"{M_NS}den")).strip()
        return f"({num})/({den})" if (num or den) else ""
    if tag == f"{M_NS}sSup":
        base = omml_to_text(node.find(f"{M_NS}e")).strip()
        sup = omml_to_text(node.find(f"{M_NS}sup")).strip()
        b_str = f"({base})" if len(base) > 1 else base
        return f"{b_str}^({sup})"
    if tag == f"{M_NS}sSub":
        base = omml_to_text(node.find(f"{M_NS}e")).strip()
        sub = omml_to_text(node.find(f"{M_NS}sub")).strip()
        return f"{base}_({sub})"
    if tag == f"{M_NS}rad":
        deg = omml_to_text(node.find(f"{M_NS}deg")).strip()
        body = omml_to_text(node.find(f"{M_NS}e")).strip()
        return f"{deg}√({body})" if deg and deg != "2" else f"√({body})"
    return "".join(omml_to_text(child) for child in node)


def parse_docx(file_bytes: bytes, filename: str = "") -> dict:
    inline_images, img_cache, lines = {}, {}, []
    img_seq = 0

    with zipfile.ZipFile(BytesIO(file_bytes)) as zf:
        names = set(zf.namelist())
        rels_map = {}
        if "word/_rels/document.xml.rels" in names:
            rel_root = ET.fromstring(zf.read("word/_rels/document.xml.rels"))
            for rel in rel_root:
                rid, target = rel.get("Id"), rel.get("Target") or ""
                if rid and target:
                    rels_map[rid] = target.lstrip("/") if target.startswith("/") else "word/" + target.replace("../", "").lstrip("./")

        def get_img_url(rid: str) -> str:
            nonlocal img_seq
            if rid in img_cache:
                return img_cache[rid]
            path = rels_map.get(rid, "")
            if not path or path not in names:
                return ""
            raw = zf.read(path)
            if len(raw) < 250:
                return ""
            ext = path.rsplit(".", 1)[-1].lower()
            mime = "image/png" if ext == "png" else ("image/gif" if ext == "gif" else "image/jpeg")
            img_seq += 1
            token = f"[[IMG_{img_seq}]]"
            inline_images[token] = f"data:{mime};base64,{base64.b64encode(raw).decode('ascii')}"
            img_cache[rid] = token
            return token

        # Named paragraph/character styles are resolved so that color or underline
        # applied through a Word style is not silently lost.
        style_defs = {}
        if "word/styles.xml" in names:
            try:
                styles_root = ET.fromstring(zf.read("word/styles.xml"))
                for style in styles_root.findall(f"{W_NS}style"):
                    sid = _val(style, "styleId", "")
                    based = style.find(f"{W_NS}basedOn")
                    base_id = _val(based, "val", "")
                    rpr = style.find(f"{W_NS}rPr")
                    ppr = style.find(f"{W_NS}pPr")
                    p_rpr = ppr.find(f"{W_NS}rPr") if ppr is not None else None
                    props = _rpr_meta(rpr)
                    props.update(_rpr_meta(p_rpr))
                    p_shd = ppr.find(f"{W_NS}shd") if ppr is not None else None
                    p_fill = str(_val(p_shd, "fill", "")).upper()
                    if p_fill and p_fill not in ("AUTO", "FFFFFF", "FFFFFF00", "000000"):
                        props["shading"] = p_fill
                    if sid:
                        style_defs[sid] = (base_id, props)
            except ET.ParseError:
                pass

        # Restore Word's auto-list labels, including A./B./C./D. options that do
        # not exist in w:t text runs.
        abstract_defs, num_to_abstract, counters = {}, {}, defaultdict(int)
        if "word/numbering.xml" in names:
            try:
                numbering_root = ET.fromstring(zf.read("word/numbering.xml"))
                for abstract in numbering_root.findall(f"{W_NS}abstractNum"):
                    abstract_id = _val(abstract, "abstractNumId", "")
                    levels = {}
                    for lvl in abstract.findall(f"{W_NS}lvl"):
                        ilvl = int(_val(lvl, "ilvl", "0"))
                        fmt = lvl.find(f"{W_NS}numFmt")
                        template = lvl.find(f"{W_NS}lvlText")
                        start = lvl.find(f"{W_NS}start")
                        levels[ilvl] = {
                            "format": _val(fmt, "val", "decimal"),
                            "template": _val(template, "val", "%1."),
                            "start": int(_val(start, "val", "1")),
                        }
                    abstract_defs[str(abstract_id)] = levels
                for num in numbering_root.findall(f"{W_NS}num"):
                    num_id = _val(num, "numId", "")
                    abs_node = num.find(f"{W_NS}abstractNumId")
                    if num_id and abs_node is not None:
                        num_to_abstract[str(num_id)] = _val(abs_node, "val", "")
            except (ET.ParseError, ValueError):
                pass

        def alpha_label(n: int, upper: bool) -> str:
            n = max(1, int(n))
            out = ""
            base = 65 if upper else 97
            while n:
                n, rem = divmod(n - 1, 26)
                out = chr(base + rem) + out
            return out

        def list_prefix(p_node) -> str:
            ppr = p_node.find(f"{W_NS}pPr")
            numpr = ppr.find(f"{W_NS}numPr") if ppr is not None else None
            if numpr is None:
                return ""
            num_node, lvl_node = numpr.find(f"{W_NS}numId"), numpr.find(f"{W_NS}ilvl")
            num_id = _val(num_node, "val", None)
            ilvl = int(_val(lvl_node, "val", "0"))
            abs_id = num_to_abstract.get(str(num_id))
            level = abstract_defs.get(str(abs_id), {}).get(ilvl)
            if not level:
                return ""
            key = (str(num_id), ilvl)
            counters[key] = counters[key] + 1 if counters[key] else level["start"]
            for k in list(counters):
                if k[0] == str(num_id) and k[1] > ilvl:
                    counters.pop(k, None)
            fmt, template = level["format"], level["template"]
            if fmt == "bullet" or fmt == "none":
                return ""
            current = counters[key]
            if fmt == "upperLetter":
                label = alpha_label(current, True)
            elif fmt == "lowerLetter":
                label = alpha_label(current, False)
            elif fmt == "decimalZero":
                label = f"{current:02d}"
            else:
                label = str(current)
            return template.replace("%1", label) + " "

        def run_meta(run, paragraph):
            # Precedence: paragraph style < run style < direct paragraph/run props.
            props = {}
            ppr = paragraph.find(f"{W_NS}pPr")
            pstyle = ppr.find(f"{W_NS}pStyle") if ppr is not None else None
            pstyle_id = _val(pstyle, "val", "")
            if pstyle_id:
                props.update(_merge_style_chain(pstyle_id, style_defs))
            rp = run.find(f"{W_NS}rPr")
            rstyle = rp.find(f"{W_NS}rStyle") if rp is not None else None
            rstyle_id = _val(rstyle, "val", "")
            if rstyle_id:
                props.update(_merge_style_chain(rstyle_id, style_defs))
            direct_p_rpr = ppr.find(f"{W_NS}rPr") if ppr is not None else None
            props.update(_rpr_meta(direct_p_rpr))
            direct_p_shd = ppr.find(f"{W_NS}shd") if ppr is not None else None
            direct_fill = str(_val(direct_p_shd, "fill", "")).upper()
            if direct_fill and direct_fill not in ("AUTO", "FFFFFF", "FFFFFF00", "000000"):
                props["shading"] = direct_fill
            props.update(_rpr_meta(rp))
            return _meta_from_props(props)

        def iter_inline_nodes(node):
            for child in node:
                if child.tag in (f"{W_NS}r", f"{M_NS}oMath", f"{M_NS}oMathPara"):
                    yield child
                elif child.tag in (f"{W_NS}hyperlink", f"{W_NS}smartTag", f"{W_NS}sdt", f"{W_NS}sdtContent", f"{W_NS}customXml", f"{W_NS}ins"):
                    yield from iter_inline_nodes(child)

        def summarize(metas):
            metas = [m for m in metas if m]
            if not metas:
                return {"marked": False, "hasU": False, "hasHl": False, "sig": "DEFAULT|u:0|h:0"}
            from collections import Counter
            sig_counts = Counter(m["sig"] for m in metas)
            non_default = [(sig, count) for sig, count in sig_counts.items() if sig != "DEFAULT|u:0|h:0"]
            sig = max(non_default, key=lambda x: x[1])[0] if non_default else "DEFAULT|u:0|h:0"
            return {
                "marked": any(m["marked"] for m in metas),
                "hasU": any(m["hasU"] for m in metas),
                "hasHl": any(m["hasHl"] for m in metas),
                "sig": sig,
            }

        def read_p(p_node) -> str:
            buf, char_meta = [], []

            def append(text: str, meta=None):
                if not text:
                    return
                buf.append(text)
                char_meta.extend([meta or {"marked": False, "hasU": False, "hasHl": False, "sig": "DEFAULT|u:0|h:0"}] * len(text))

            prefix = list_prefix(p_node)
            append(prefix)
            for node in iter_inline_nodes(p_node):
                if node.tag in (f"{M_NS}oMath", f"{M_NS}oMathPara"):
                    append(omml_to_text(node))
                    continue
                if node.tag != f"{W_NS}r":
                    continue
                meta = run_meta(node, p_node)
                text_parts = []
                for child in node:
                    if child.tag == f"{W_NS}t":
                        text_parts.append(child.text or "")
                    elif child.tag == f"{W_NS}tab":
                        text_parts.append("    ")
                    elif child.tag in (f"{W_NS}br", f"{W_NS}cr"):
                        text_parts.append("\n")
                append("".join(text_parts), meta)
                for blip in node.findall(f".//{A_NS}blip"):
                    token = get_img_url(blip.get(f"{R_NS}embed"))
                    if token:
                        append(f" {token} ")

            text = "".join(buf)
            tags = []
            matches = list(_OPTION_RE.finditer(text))
            for i, match in enumerate(matches):
                label = match.group(2).upper()
                label_pos = match.start(2)
                content_end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
                meta = summarize(char_meta[label_pos:content_end])
                star = bool(match.group(1) or match.group(3) or match.group(4))
                tags.append(f"[[OPTSTYLE:{label}:{int(meta['hasU'])}:{int(meta['hasHl'])}:{int(meta['marked'] or star)}:{meta['sig']}]]")

            if not matches:
                meta = summarize(char_meta)
                if meta["marked"] or meta["sig"] != "DEFAULT|u:0|h:0":
                    tags.append(f"[[RUNSTYLE:{int(meta['hasU'])}:{int(meta['hasHl'])}:{int(meta['marked'])}:{meta['sig']}]]")
            line = text.strip()
            return f"{line} {' '.join(tags)}" if tags and line else line

        document = ET.fromstring(zf.read("word/document.xml"))
        body = document.find(f"{W_NS}body")
        for block in (body if body is not None else []):
            if block.tag == f"{W_NS}p":
                text = read_p(block)
                if text:
                    lines.append(text)
                continue
            if block.tag != f"{W_NS}tbl":
                continue

            rows = []
            for tr in block.findall(f".//{W_NS}tr"):
                cells = []
                for tc in tr.findall(f"./{W_NS}tc"):
                    paras = [read_p(p) for p in tc.findall(f"./{W_NS}p")]
                    cells.append(" ".join(x for x in paras if x).strip())
                if any(cells):
                    rows.append(cells)

            plain = [[re.sub(r"\[\[(?:OPTSTYLE|RUNSTYLE|MARKED|STAR):[^\]]+\]\]", "", c).strip() for c in row] for row in rows]
            num_cell = lambda v: bool(re.fullmatch(r"(?:Câu\s*)?\d{1,3}[.)]?", str(v or "").strip(), re.I))
            ans_cell = lambda v: bool(re.fullmatch(r"[A-D][.)]?", str(v or "").strip(), re.I))
            answer_lines = []
            for i in range(len(plain) - 1):
                top, bottom = plain[i], plain[i + 1]
                if len(top) >= 2 and len(top) == len(bottom) and all(map(num_cell, top)) and all(map(ans_cell, bottom)):
                    for n, a in zip(top, bottom):
                        n = re.sub(r"^Câu\s*", "", n, flags=re.I).rstrip(".)")
                        answer_lines.append(f"{n}. {a[0].upper()}")
                    break
            if not answer_lines and plain and all(len(r) >= 2 and num_cell(r[0]) and ans_cell(r[1]) for r in plain):
                for row in plain:
                    n = re.sub(r"^Câu\s*", "", row[0], flags=re.I).rstrip(".)")
                    answer_lines.append(f"{n}. {row[1][0].upper()}")
            if answer_lines:
                lines.append("BẢNG ĐÁP ÁN")
                lines.append(" | ".join(answer_lines))
                continue

            # Preserve ordinary tables as readable rows. Do not rasterize them
            # inside the Python parser; that destroyed searchable math/text.
            for row in rows:
                cells = [c.strip() for c in row if c and c.strip()]
                if cells:
                    lines.append(" | ".join(cells))

    return {
        "text": "\n".join(lines),
        "inline_images": inline_images,
        "title": os.path.splitext(os.path.basename(filename))[0],
    }
