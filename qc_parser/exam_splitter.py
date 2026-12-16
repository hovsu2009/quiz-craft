import re
from .sci_norm import detect_subject, normalize_sci_text


def _extract_media(text: str, inline_images: dict, subject: str, preserve_newlines: bool = False):
    media = []
    def _repl(m):
        tok = m.group(0)
        if tok in inline_images:
            media.append({"type": "image", "url": inline_images[tok]})
        return " "
    clean = re.sub(r"\[\[IMG_\d+\]\]", _repl, str(text or ""))
    clean = re.sub(r"\[\[MARKED:[A-D,]+\]\]", "", clean)
    clean = re.sub(r"(?:^|\n|\s+)(?:PHẦN|Phần)\s*(?:I{1,3}|IV|[1-4])\b[\s\S]*$", "", clean, flags=re.I)
    clean = re.sub(r"(?:^|\n|\s+)Thí\s+sinh\s+trả\s+lời\s+từ\s+câu[\s\S]*$", "", clean, flags=re.I)
    if preserve_newlines:
        lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in clean.split("\n")]
        clean = "\n".join(ln for ln in lines if ln)
        clean = re.sub(r"\s+(?=\(\d+\)\s+[A-ZÀ-ỸĐ])", "\n", clean)
        clean = re.sub(r"\s+(?=[•▪➢\-–]\s+[A-ZÀ-ỸĐ])", "\n", clean)
        norm_lines = [normalize_sci_text(ln, subject) for ln in clean.split("\n")]
        return "\n".join(norm_lines).strip(), media
    clean = re.sub(r"\s+", " ", clean).strip()
    return normalize_sci_text(clean, subject), media
def _parse_answer_keys(key_text: str):
    mcq_key, tf_key, short_key, exp_map = {}, {}, {}, {}
    for m in re.finditer(r"(?:Câu\s*)?(\d{1,3})\s*[:.\-–)]\s*([A-D])(?![a-zA-ZÀ-ỹ0-9])", key_text):
        mcq_key[int(m.group(1))] = ord(m.group(2).upper()) - 65
    for m in re.finditer(r"(?:Câu\s*)?(\d{1,3})\s*[:.\-–)]\s*([ĐSTF]{4})\b", key_text, flags=re.I):
        tf_key[int(m.group(1))] = [c.upper() in ("Đ", "T") for c in m.group(2)]
    for m in re.finditer(r"(?:^|\n)\s*(?:Câu\s*)?(\d{1,3})\s*[:.\-–)]\s*([^\n]{1,35})", key_text):
        n, val = int(m.group(1)), m.group(2).strip()
        if not re.fullmatch(r"[A-D]", val, re.I) and not re.fullmatch(r"[ĐSTF]{4}", val, re.I):
            short_key[n] = val
    for sb in re.split(r"(?=(?:^|\n)\s*Câu\s+\d+\s*[:.)\-–])", key_text, flags=re.I):
        hm = re.match(r"^\s*Câu\s+(\d+)\s*[:.)\-–]\s*(.*)", sb, flags=re.I | re.S)
        if hm:
            exp_map[int(hm.group(1))] = hm.group(2).strip()
    return mcq_key, tf_key, short_key, exp_map


def split_exam_to_json(raw_text: str, inline_images: dict, fallback_title: str = "") -> dict:
    text = str(raw_text or "").replace("\r", "")
    subject = detect_subject(text)
    ans_split = re.split(
        r"(?:^|\n)\s*(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN\s*(?:CHI\s+TIẾT|THAM\s+KHẢO)?|HƯỚNG\s+DẪN\s+GIẢI|LỜI\s+GIẢI\s+CHI\s+TIẾT)\s*[:\-–]?\s*(?:\n|$)",
        text, flags=re.I
    )
    body_text = ans_split[0]
    key_text = "\n".join(ans_split[1:])
    mcq_key, tf_key, short_key, exp_map = _parse_answer_keys(key_text)

    first_lines = [l.strip() for l in body_text.split("\n")[:5] if l.strip() and not re.match(r"^Câu\s+\d+", l.strip(), re.I)]
    exam_title = first_lines[0][:120] if first_lines else (fallback_title or "Đề thi nhập tự động")

    blocks = [b.strip() for b in re.split(r"(?=(?:^|\n)\s*Câu\s+\d+\s*[:.)\-–])", body_text, flags=re.I) if re.match(r"^Câu\s+\d+", b.strip(), re.I)]
    questions = []

    for idx, blk in enumerate(blocks):
        nm = re.match(r"^Câu\s+(\d+)\s*[:.)\-–]\s*", blk, re.I)
        q_num = int(nm.group(1)) if nm else (idx + 1)
        rest = blk[nm.end():].strip() if nm else blk

        inline_exp = ""
        exp_m = re.search(r"(?:^|\n)\s*(?:Lời\s+giải|Hướng\s+dẫn|Giải)\s*[:.\-–]\s*", rest, flags=re.I)
        if exp_m:
            inline_exp = rest[exp_m.end():].strip()
            rest = rest[:exp_m.start()].strip()

        marked_m = re.search(r"\[\[MARKED:([A-D,]+)\]\]", blk)
        marked_ans = (ord(marked_m.group(1)[0]) - 65) if marked_m else None
        explanation = normalize_sci_text(inline_exp or exp_map.get(q_num, ""), subject)

        rest = re.sub(r"(?:^|\n|\s+)(?:PHẦN|Phần)\s*(?:I{1,3}|IV|[1-4])\b[\s\S]*$", "", rest, flags=re.I).strip()

        # 1. Câu Đúng / Sai (4 ý a, b, c, d hoặc A), B), C), D))
        has_lower_tf = bool(re.search(r"(?:^|\n|\s+)a\)\s+", rest) and re.search(r"(?:^|\n|\s+)b\)\s+", rest))
        has_upper_paren_tf = bool(re.search(r"(?:^|\n|\s+)A\)\s+", rest) and re.search(r"(?:^|\n|\s+)B\)\s+", rest) and not re.search(r"(?:^|\n|\s+)A\.\s+", rest))
        tf_pat = r"(?:^|\n|\s+)[a-d][.)]\s+" if has_lower_tf else (r"(?:^|\n|\s+)[A-D]\)\s+" if has_upper_paren_tf else r"(?:^|\n)\s*[a-d][.)]\s+")
        tf_m = re.search(tf_pat, rest)
        if tf_m and (has_lower_tf or has_upper_paren_tf or re.search(r"(?:^|\n)\s*b[.)]\s+", rest)):
            prompt, q_media = _extract_media(rest[:tf_m.start()], inline_images, subject, preserve_newlines=True)
            parts = [p.strip() for p in re.split(tf_pat, rest[tf_m.start():]) if p.strip()][:4]
            if len(parts) >= 2:
                k_arr = tf_key.get(q_num, [True, False, True, False])
                statements = []
                for j, pt in enumerate(parts):
                    st_txt, st_med = _extract_media(pt, inline_images, subject, preserve_newlines=True)
                    statements.append({"text": st_txt, "correct": bool(k_arr[j]) if j < len(k_arr) else False, "media": st_med})
                q_obj = {"type": "truefalse", "level": "", "prompt": prompt, "statements": statements, "explanation": explanation}
                if q_media:
                    q_obj["media"] = q_media[0]
                questions.append(q_obj)
                continue

        # 2. Câu Trắc nghiệm (A, B, C, D)
        opt_m = re.search(r"(?:^|\n|\s+)A[.)]\s+", rest)
        if opt_m and re.search(r"(?:^|\n|\s+)B[.)]\s+", rest):
            prompt, q_media = _extract_media(rest[:opt_m.start()], inline_images, subject, preserve_newlines=True)
            raw_opts = [o.strip() for o in re.split(r"(?:^|\n|\s+)[A-D][.)]\s+", rest[opt_m.start():]) if o.strip()][:4]
            if len(raw_opts) >= 2:
                options, option_media = [], []
                for ro in raw_opts:
                    o_txt, o_med = _extract_media(ro, inline_images, subject, preserve_newlines=False)
                    options.append(o_txt or ("Hình ảnh" if o_med else ""))
                    option_media.append(o_med[0] if o_med else {"type": "none", "url": ""})
                ans_idx = mcq_key.get(q_num) if q_num in mcq_key else (marked_ans if marked_ans is not None else 0)
                if not (0 <= ans_idx < len(options)):
                    ans_idx = 0
                q_obj = {"type": "multiple", "level": "", "prompt": prompt, "options": options, "answer": ans_idx, "explanation": explanation}
                if q_media:
                    q_obj["media"] = q_media[0]
                if any(m["type"] == "image" for m in option_media):
                    q_obj["optionMedia"] = option_media
                questions.append(q_obj)
                continue

        # 3. Câu Trả lời ngắn / Tự luận
        prompt, q_media = _extract_media(rest, inline_images, subject, preserve_newlines=True)
        ans_short = short_key.get(q_num, "")
        q_obj = {"type": "short" if ans_short else "essay", "level": "", "prompt": prompt, "answer": ans_short, "explanation": explanation}
        if q_media:
            q_obj["media"] = q_media[0]
        questions.append(q_obj)

    return {"examTitle": exam_title, "subject": subject, "questions": questions}
