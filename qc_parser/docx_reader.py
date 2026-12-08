import os
import re
import base64
import zipfile
import xml.etree.ElementTree as ET
from io import BytesIO

_BASE = "{http://schemas." + "openxmlformats.org/"
W_NS = _BASE + "wordprocessingml/2006/main}"
M_NS = _BASE + "officeDocument/2006/math}"
A_NS = _BASE + "drawingml/2006/main}"
R_NS = _BASE + "officeDocument/2006/relationships}"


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
        return f"{deg}√({body})" if deg else f"√({body})"
    return "".join(omml_to_text(child) for child in node)


def is_run_marked_answer(r_node) -> bool:
    r_pr = r_node.find(f"{W_NS}rPr")
    if r_pr is None:
        return False
    color = r_pr.find(f"{W_NS}color")
    if color is not None:
        val = (color.get(f"{W_NS}val") or "").upper()
        if val in ("FF0000", "C00000", "E00000", "D00000", "00B050", "008000", "0070C0"):
            return True
    u = r_pr.find(f"{W_NS}u")
    if u is not None and (u.get(f"{W_NS}val") or "single") != "none":
        return True
    hl = r_pr.find(f"{W_NS}highlight")
    if hl is not None and (hl.get(f"{W_NS}val") or "none") != "none":
        return True
    return False


def parse_docx(file_bytes: bytes, filename: str = "") -> dict:
    inline_images, img_cache, lines, img_seq = {}, {}, [], 0
    with zipfile.ZipFile(BytesIO(file_bytes)) as zf:
        rels_map = {}
        if "word/_rels/document.xml.rels" in zf.namelist():
            for rel in ET.fromstring(zf.read("word/_rels/document.xml.rels")):
                rid, target = rel.get("Id"), rel.get("Target") or ""
                if rid and target:
                    rels_map[rid] = target.lstrip("/") if target.startswith("/") else "word/" + target.lstrip("./")

        def get_img_url(rid: str) -> str:
            if rid in img_cache:
                return img_cache[rid]
            path = rels_map.get(rid, "")
            if not path or path not in zf.namelist() or len(zf.read(path)) < 350:
                return ""
            ext = path.rsplit(".", 1)[-1].lower()
            mime = "image/png" if ext == "png" else ("image/gif" if ext == "gif" else "image/jpeg")
            url = f"data:{mime};base64,{base64.b64encode(zf.read(path)).decode('ascii')}"
            img_cache[rid] = url
            return url

        def read_p(p_node) -> str:
            nonlocal img_seq
            buf, marked = [], set()
            for elem in p_node:
                if elem.tag in (f"{M_NS}oMath", f"{M_NS}oMathPara"):
                    buf.append(omml_to_text(elem))
                elif elem.tag == f"{W_NS}r":
                    is_ans = is_run_marked_answer(elem)
                    txt = "".join(c.text or "" for c in elem if c.tag == f"{W_NS}t")
                    if is_ans and txt.strip():
                        m = re.match(r"^\s*([A-D])\s*[.)]", txt)
                        if m:
                            marked.add(m.group(1).upper())
                    buf.append(txt)
                    for blip in elem.findall(f".//{A_NS}blip"):
                        url = get_img_url(blip.get(f"{R_NS}embed"))
                        if url:
                            img_seq += 1
                            tok = f"[[IMG_{img_seq}]]"
                            inline_images[tok] = url
                            buf.append(f" {tok} ")
            line = "".join(buf).strip()
            return f"{line} [[MARKED:{','.join(sorted(marked))}]]" if (marked and line) else line

        body = ET.fromstring(zf.read("word/document.xml")).find(f"{W_NS}body")
        for blk in (body if body is not None else []):
            if blk.tag == f"{W_NS}p":
                t = read_p(blk)
                if t:
                    lines.append(t)
            elif blk.tag == f"{W_NS}tbl":
                for tr in blk.findall(f".//{W_NS}tr"):
                    cells = [" ".join(filter(None, (read_p(p) for p in tc.findall(f".//{W_NS}p")))) for tc in tr.findall(f"./{W_NS}tc")]
                    cells = [c.strip() for c in cells if c.strip()]
                    if cells:
                        lines.append("    ".join(cells))

    return {"text": "\n".join(lines), "inline_images": inline_images, "title": os.path.splitext(os.path.basename(filename))[0]}
