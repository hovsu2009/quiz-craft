"""Split extracted Word/PDF text into Quiz Craft question JSON.

Supports:
- question labels such as 'Câu 9 [NB]:' and 'Câu 2 (Trắc nghiệm) [VD]:'
- A/B/C/D correctness indicated by answer keys, colors, underline, highlight,
  distinctive formatting, stars/check marks, or option-label markers
- separate answer-key sections at the end or beginning of a document
- two-row answer-key tables (question numbers row + answer letters row)
- four-part true/false answer keys and short-answer keys
"""
from __future__ import annotations

import re
from collections import Counter
from .sci_norm import detect_subject, normalize_sci_text
from .vn_spell_math import repair_split_syllables

_MARKS = "*★☆✱✦✓✔☑"
_MARK_RE = re.compile(rf"[{re.escape(_MARKS)}]")
_Q_HEAD = re.compile(
    r"^\s*(?:Câu|Bài|Question)\s+(\d{1,4})(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\)))*\s*[:.)\-–]\s*",
    re.I,
)
_Q_SPLIT = re.compile(
    r"(?=(?:^|\n)\s*(?:Câu|Bài|Question)\s+\d{1,4}(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\)))*\s*[:.)\-–])",
    re.I,
)
_Q_ONE = re.compile(
    r"(?:^|\n)\s*(?:Câu|Bài|Question)\s+1(?:(?:\s*\[[^\]\r\n]{1,48}\])|(?:\s*\([^()\r\n]{1,48}\)))*\s*[:.)\-–]",
    re.I,
)
_ANSWER_HEADING = re.compile(
    r"(?im)^\s*(?:"
    r"BẢNG\s+(?:ĐÁP\s+ÁN|TRẢ\s+LỜI)(?:\s+(?:TRẮC\s+NGHIỆM|THAM\s+KHẢO))?|"
    r"ĐÁP\s*ÁN(?:\s+(?:TRẮC\s+NGHIỆM|ĐÚNG\s*/?\s*SAI|TỰ\s*LUẬN|TRẢ\s+LỜI\s+NGẮN|PHẦN\s*(?:I{1,3}|[1-3])|CHI\s+TIẾT|THAM\s+KHẢO|TÓM\s+TẮT|NHANH|CỦA\s+ĐỀ|TỪ\s+CÂU\s+\d+(?:\s+ĐẾN\s+CÂU\s+\d+)?))?|"
    r"ĐÁP\s*ÁN\s*(?:VÀ|&)\s*(?:LỜI\s+GIẢI|HƯỚNG\s+DẪN\s+GIẢI)|"
    r"ANSWER\s*KEY|KEY\s*ANSWERS|HƯỚNG\s+DẪN\s+GIẢI|LỜI\s+GIẢI\s+CHI\s+TIẾT"
    r")\s*[:\-–]?\s*$"
)


def _strip_parser_tags(text: str) -> str:
    s = str(text or "")
    s = re.sub(r"\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR):[^\]]+\]\]", "", s)
    s = re.sub(rf"(?<!\w)[{re.escape(_MARKS)}](?!\w)", "", s)
    return s


def _extract_media(text: str, inline_images: dict, subject: str, preserve_newlines: bool = False):
    media = []

    def _repl(match):
        token = match.group(0)
        if token in inline_images:
            media.append({"type": "image", "url": inline_images[token]})
        return " "

    text = repair_split_syllables(text)
    clean = re.sub(r"\[\[IMG_\d+\]\]", _repl, str(text or ""))
    clean = re.sub(r"\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR):[^\]]+\]\]", "", clean)
    clean = re.sub(r"(?:^|\n)\s*(?:PHẦN|Phần)\s*(?:I{1,3}|IV|[1-4])\b[^\n]*$", "", clean, flags=re.I)
    clean = re.sub(r"(?:^|\n)\s*Thí\s+sinh\s+trả\s+lời\s+từ\s+câu[^\n]*$", "", clean, flags=re.I)
    if preserve_newlines:
        lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in clean.split("\n")]
        clean = "\n".join(ln for ln in lines if ln)
        clean = re.sub(r"\s+(?=\(\d+\)\s+[A-ZÀ-ỸĐ])", "\n", clean)
        clean = re.sub(r"\s+(?=[•▪➢\-–]\s+[A-ZÀ-ỸĐ])", "\n", clean)
        norm_lines = [normalize_sci_text(ln, subject) for ln in clean.split("\n")]
        return "\n".join(norm_lines).strip(), media
    clean = re.sub(r"\s+", " ", clean).strip()
    return normalize_sci_text(clean, subject), media


def _style_candidates(option_text: str):
    candidates = []
    for m in re.finditer(r"\[\[RUNSTYLE:([01]):([01]):([01]):([^\]]+)\]\]", option_text):
        candidates.append({
            "has_u": m.group(1) == "1",
            "has_hl": m.group(2) == "1",
            "marked": m.group(3) == "1",
            "sig": m.group(4),
        })
    return candidates


def _choose_unique_style(candidates: list[dict]):
    if not candidates:
        return False
    explicit = [c for c in candidates if c["has_u"] or c["has_hl"]]
    if explicit:
        return True
    strong = [c for c in candidates if c["marked"]]
    if strong:
        return True
    counts = Counter(c["sig"] for c in candidates)
    distinct = [c for c in candidates if c["sig"] and not c["sig"].startswith("DEFAULT") and counts[c["sig"]] == 1]
    return bool(distinct)


def _marked_option_index(block: str, options_raw: list[dict]):
    # DOCX reader emits the option letter in OPTSTYLE so the marker still works
    # even when it is appended after the last paragraph/run in a DOCX question.
    explicit_letters = []
    for m in re.finditer(r"\[\[OPTSTYLE:([A-D]):([01]):([01]):([01]):([^\]]+)\]\]", block):
        letter, has_u, has_hl, marked, sig = m.groups()
        if has_u == "1" or has_hl == "1" or marked == "1":
            explicit_letters.append(ord(letter.upper()) - 65)
    if len(set(explicit_letters)) == 1:
        return explicit_letters[0]
    if len(set(explicit_letters)) > 1:
        return None

    opt_sigs = {
        ord(m.group(1).upper()) - 65: m.group(5)
        for m in re.finditer(r"\[\[OPTSTYLE:([A-D]):([01]):([01]):([01]):([^\]]+)\]\]", block)
    }
    if len(opt_sigs) >= 3:
        sig_counts = Counter(opt_sigs.values())
        distinct_opt = [idx for idx, sig in opt_sigs.items() if sig and not sig.startswith("DEFAULT") and sig_counts[sig] == 1]
        if len(distinct_opt) == 1:
            return distinct_opt[0]

    # Legacy Python DOCX reader emits [[MARKED:A]].
    marked = []
    for m in re.finditer(r"\[\[MARKED:([A-D,]+)\]\]", block):
        marked.extend(ord(letter) - 65 for letter in m.group(1).upper().split(",") if letter in "ABCD")
    if len(set(marked)) == 1:
        return marked[0]
    if len(set(marked)) > 1:
        return None

    # PDF run styles are attached to their option's text, so compare each option.
    style_indices = [i for i, opt in enumerate(options_raw) if _choose_unique_style(_style_candidates(opt["text"]))]
    if len(style_indices) == 1:
        return style_indices[0]
    if len(style_indices) > 1:
        return None

    star_indices = []
    for i, opt in enumerate(options_raw):
        text = re.sub(r"\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR):[^\]]+\]\]", "", str(opt["text"] or "")).strip()
        header = re.sub(r"\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR):[^\]]+\]\]", "", str(opt.get("header") or ""))
        if _MARK_RE.search(header) or re.match(rf"^\s*[{re.escape(_MARKS)}]", text) or re.search(rf"[{re.escape(_MARKS)}]\s*$", text):
            star_indices.append(i)
    if len(star_indices) == 1:
        return star_indices[0]
    return None


def _parse_answer_keys(key_text: str):
    mcq_key, tf_key, short_key, exp_map = {}, {}, {}, {}
    sections = re.split(r"(?=(?:^|\n)\s*(?:PHẦN|Phần)\s*(?:I{1,3}|[1-3])\b)", key_text, flags=re.I)
    active_part = "multiple"

    def put_mcq(n, letter):
        n = int(n)
        idx = ord(str(letter).upper()) - 65
        if n > 0 and 0 <= idx <= 3:
            mcq_key.setdefault(n, idx)

    for section in sections:
        head = section[:220]
        if re.search(r"(?:^|\b)(?:PHẦN|Phần)\s*(?:III|3)\b", head, re.I) or re.search(r"trả\s+lời\s+ngắn", head, re.I):
            active_part = "short"
        elif re.search(r"(?:^|\b)(?:PHẦN|Phần)\s*(?:II|2)\b", head, re.I) or re.search(r"đúng\s*/?\s*sai", head, re.I):
            active_part = "truefalse"
        elif re.search(r"(?:^|\b)(?:PHẦN|Phần)\s*(?:I|1)\b", head, re.I) or re.search(r"trắc\s+nghiệm", head, re.I):
            active_part = "multiple"

        # 1) Two-row tables: row of question numbers followed by row of letters.
        lines = [ln.strip() for ln in section.splitlines() if ln.strip()]
        for i in range(len(lines) - 1):
            nums = re.findall(r"\d{1,3}", lines[i])
            letters = re.findall(r"[A-D]", lines[i + 1], flags=re.I)
            if len(nums) >= 2 and len(nums) == len(letters) and re.fullmatch(r"[\d\s|,;.:()]+", lines[i]) and re.fullmatch(r"[A-Da-d\s|,;.:()]+", lines[i + 1]):
                for n, letter in zip(nums, letters):
                    put_mcq(n, letter)

        # 2) Four-part true/false keys, including Đ-S-Đ-S, Đ/S/Đ/S, and Đ S Đ S.
        tf_pattern = re.compile(r"(?:Câu\s*)?(\d{1,3})\s*[:.\-–)]\s*([ĐđSsTtFf](?:[\s,;/|+\-–]*[ĐđSsTtFf]){3})(?![A-Za-zÀ-ỹ0-9])", re.I)
        for m in tf_pattern.finditer(section):
            marks = re.findall(r"[ĐđSsTtFf]", m.group(2))
            if len(marks) == 4:
                tf_key.setdefault(int(m.group(1)), [x.upper() in ("Đ", "T") for x in marks])
        # Compact T/F row: '1 Đ S Đ S' or '1. ĐSĐS'.
        for m in re.finditer(r"(?:^|\n)\s*(\d{1,3})\s*[.)]?\s+([ĐđSsTtFf]{4})\s*(?=$|\n)", section, re.I):
            marks = list(m.group(2))
            tf_key.setdefault(int(m.group(1)), [x.upper() in ("Đ", "T") for x in marks])

        if active_part == "short":
            for m in re.finditer(r"(?:Câu\s*)?(\d{1,4})\s*[:.)\-–]\s*([+\-−]?\d+(?:[.,/]\d+)?)(?=$|[\s|;,a-zA-Z%°])", section, re.I):
                short_key.setdefault(int(m.group(1)), m.group(2).replace("−", "-"))

        if active_part == "multiple":
            # Common answer-key formats: 1. A; Câu 2: B; 3-C; and compact 1A 2B.
            for m in re.finditer(r"(?:^|[\s|;,])(?:Câu\s*)?(\d{1,3})\s*(?:(?:[:.=?\-–)]\s*)|\s*)?([A-D])(?=$|[\s|;,])", section, re.I):
                put_mcq(m.group(1), m.group(2))

        # Key explanations can be stored as 'Câu 1: Đáp án A. ...'.
        for seg in re.split(r"(?=(?:^|\n)\s*Câu\s+\d+(?:\s*\[[^\]]+\])?\s*[:.)\-–])", section, flags=re.I):
            hm = re.match(r"^\s*Câu\s+(\d+)(?:\s*\[[^\]]+\])?\s*[:.)\-–]\s*(.*)$", seg, flags=re.I | re.S)
            if hm:
                qn, body = int(hm.group(1)), hm.group(2).strip()
                if qn not in mcq_key:
                    ans = re.match(r"(?:Đáp\s*án|Chọn)\s*[:.]?\s*([A-D])\b", body, re.I) or re.match(r"([A-D])\b", body, re.I)
                    if ans:
                        put_mcq(qn, ans.group(1))
                expl = re.sub(r"^(?:Đáp\s*án|Chọn)\s*[:.]?\s*[A-D]\s*[.\-–:]?\s*", "", body, flags=re.I).strip()
                if len(expl) > 25:
                    exp_map.setdefault(qn, expl)

    return mcq_key, tf_key, short_key, exp_map


_INLINE_OPT_RE = re.compile(rf"(?:^|(?<=\s))([{re.escape(_MARKS)}]\s*)?([A-D])\s*([{re.escape(_MARKS)}]?)\s*[.)]\s*([{re.escape(_MARKS)}]?)\s*")


def _inline_options(rest: str) -> list:
    """Tìm lần lượt A, B, C, D khi các phương án chỉ cách nhau một dấu cách."""
    found, want = [], "A"
    for m in _INLINE_OPT_RE.finditer(rest):
        if m.group(2) == want:
            found.append(m)
            if want == "D":
                break
            want = chr(ord(want) + 1)
    return found if len(found) >= 3 else []


def _number_plain_questions(text: str) -> str:
    """Đề đánh số "1." / "2)" thay cho "Câu 1:" """
    if re.search(r"(?:^|\n)\s*(?:Câu|Bài|Question)\s+\d", text, re.I):
        return text
    expected, lines = 1, text.split("\n")
    for i, line in enumerate(lines):
        m = re.match(r"^\s*(\d{1,3})\s*[.)]\s+(?=\S)", line)
        if m and int(m.group(1)) == expected:
            lines[i] = f"Câu {expected}: {line[m.end():]}"
            expected += 1
    return "\n".join(lines) if expected > 2 else text


def split_exam_to_json(raw_text: str, inline_images: dict | None, fallback_title: str = "") -> dict:
    text = _number_plain_questions(str(raw_text or "").replace("\r", ""))
    inline_images = inline_images or {}
    subject = detect_subject(text)

    first_q = _Q_ONE.search(text)
    if first_q:
        prefix = text[:first_q.start()]
        rest_all = text[first_q.start():]
    else:
        prefix, rest_all = "", text

    answer_match = _ANSWER_HEADING.search(rest_all)
    if answer_match:
        # Keep the pre-question title/section labels in the body so Part I/II/III
        # is not lost when the first question is separated from the document head.
        body_text = "\n".join(x for x in (prefix, rest_all[:answer_match.start()]) if x.strip())
        # Retain the answer heading itself: 'ĐÁP ÁN PHẦN III' tells the parser
        # whether following numeric answers belong to the short-answer section.
        key_text = "\n".join(x for x in (prefix, answer_match.group(0), rest_all[answer_match.end():]) if x.strip())
    else:
        body_text = "\n".join(x for x in (prefix, rest_all) if x.strip())
        key_text = prefix

    # Keep a readable title, but do not mistake key headings for the exam title.
    first_lines = [ln.strip() for ln in prefix.splitlines() if ln.strip()]
    first_lines = [ln for ln in first_lines if not re.search(r"(?:đáp\s*án|answer\s*key|bảng\s+đáp)", ln, re.I)]
    exam_title = (first_lines[0][:120] if first_lines else (fallback_title or "Đề thi nhập tự động"))
    mcq_key, tf_key, short_key, exp_map = _parse_answer_keys(key_text)

    sections = re.split(r"(?=(?:^|\n)\s*(?:PHẦN|Phần)\s*(?:I{1,3}|IV|[1-4])\b)", body_text, flags=re.I)
    tagged_blocks = []
    current_type = "auto"
    for section in sections:
        head = section[:180]
        if re.search(r"(?:^|\b)(?:PHẦN|Phần)\s*(?:IV|4)\b", head, re.I) or re.search(r"tự\s*luận", head, re.I):
            current_type = "essay"
        elif re.search(r"(?:^|\b)(?:PHẦN|Phần)\s*(?:III|3)\b", head, re.I) or re.search(r"trả\s*lời\s*ngắn", head, re.I):
            current_type = "short"
        elif re.search(r"(?:^|\b)(?:PHẦN|Phần)\s*(?:II|2)\b", head, re.I) or re.search(r"đúng\s*/?\s*sai", head, re.I):
            current_type = "truefalse"
        elif re.search(r"(?:^|\b)(?:PHẦN|Phần)\s*(?:I|1)\b", head, re.I) or re.search(r"trắc\s*nghiệm", head, re.I):
            current_type = "multiple"
        blocks = [b.strip() for b in _Q_SPLIT.split(section) if _Q_HEAD.match(b.strip())]
        tagged_blocks.extend((b, current_type) for b in blocks)

    questions = []
    option_re = re.compile(rf"(?:^|\n|\t|\s{{2,}})([{re.escape(_MARKS)}]\s*)?([A-D])\s*([{re.escape(_MARKS)}]?)\s*[.)]\s*([{re.escape(_MARKS)}]?)\s*")

    for idx, (block, sec_hint) in enumerate(tagged_blocks):
        header = _Q_HEAD.match(block)
        q_num = int(header.group(1)) if header else idx + 1
        rest = block[header.end():].strip() if header else block
        rest = re.sub(r"(?:^|\n)\s*(?:PHẦN|Phần)\s*(?:I{1,3}|IV|[1-4])\b[^\n]*$", "", rest, flags=re.I).strip()

        inline_exp = ""
        exp_match = re.search(r"(?:^|\n)\s*(?:Lời\s+giải|Hướng\s+dẫn|Giải)\s*[:.\-–]\s*", rest, flags=re.I)
        if exp_match:
            inline_exp = rest[exp_match.end():].strip()
            rest = rest[:exp_match.start()].strip()
        explanation = normalize_sci_text(inline_exp or exp_map.get(q_num, ""), subject)

        # Detect true/false parts before A/B/C/D multiple-choice options.
        has_lower_tf = bool(re.search(r"(?:^|\n|\s+)a\s*[.):\-–]\s+", rest) and re.search(r"(?:^|\n|\s+)b\s*[.):\-–]\s+", rest))
        has_upper_tf = sec_hint == "truefalse" and bool(re.search(r"(?:^|\n|\s+)A\s*[.):\-–]\s+", rest) and re.search(r"(?:^|\n|\s+)B\s*[.):\-–]\s+", rest))
        tf_start_re = re.compile(r"(?:^|\n|\s+)a\s*[.):\-–]\s+") if has_lower_tf else (re.compile(r"(?:^|\n|\s+)A\s*[.):\-–]\s+") if has_upper_tf else re.compile(r"(?:^|\n)\s*a\s*[.):\-–]\s+"))
        tf_split_re = re.compile(r"(?:^|\n|\s+)[a-d]\s*[.):\-–]\s+") if has_lower_tf else (re.compile(r"(?:^|\n|\s+)[A-D]\s*[.):\-–]\s+") if has_upper_tf else re.compile(r"(?:^|\n)\s*[a-d]\s*[.):\-–]\s+"))
        tf_match = tf_start_re.search(rest)
        if tf_match and (has_lower_tf or has_upper_tf or re.search(r"(?:^|\n)\s*b\s*[.):\-–]\s+", rest)):
            raw_prompt = re.sub(r"(?:^|\n)\s*(?:Đáp\s*án|Lời\s*giải|Hướng\s*dẫn)\s*[:.\-–]?\s*$", "", rest[:tf_match.start()], flags=re.I).strip()
            statement_parts = [p.strip() for p in tf_split_re.split(rest[tf_match.start():]) if p.strip()][:4]
            if len(statement_parts) >= 2:
                key = tf_key.get(q_num)
                statements = []
                for j, part in enumerate(statement_parts):
                    st_txt, st_media = _extract_media(part, inline_images, subject, preserve_newlines=True)
                    statements.append({"text": st_txt, "correct": bool(key[j]) if key and j < len(key) else False, "media": st_media})

                def _norm_key(s: str) -> str:
                    s = re.sub(r"^[\s\-–—•▪➢*+a-d.)]+", "", str(s or "").lower())
                    return re.sub(r"\W+", "", s)[:45]

                st_keys = [_norm_key(st["text"]) for st in statements if len(_norm_key(st["text"])) >= 8]
                if len(st_keys) >= 2:
                    p_lines = raw_prompt.split("\n")
                    while len(p_lines) > 1:
                        last_line = p_lines[-1].strip()
                        if not re.match(r"^[\-–—•▪➢*+]", last_line):
                            break
                        lk = _norm_key(last_line)
                        if len(lk) >= 8 and any(sk.startswith(lk[:25]) or lk.startswith(sk[:25]) for sk in st_keys):
                            p_lines.pop()
                        else:
                            break
                    raw_prompt = "\n".join(p_lines).strip()

                prompt, q_media = _extract_media(raw_prompt, inline_images, subject, preserve_newlines=True)
                q_obj = {
                    "type": "truefalse", "level": "", "prompt": prompt,
                    "statements": statements, "explanation": explanation,
                    "missingAnswer": q_num not in tf_key,
                }
                if q_media:
                    q_obj["media"] = q_media[0]
                questions.append(q_obj)
                continue

        matches = list(option_re.finditer(rest))
        if len(matches) < 4:
            inline = _inline_options(rest)
            if len(inline) > len(matches):
                matches = inline
        if len(matches) >= 2 and matches[0].group(2).upper() == "A" and any(m.group(2).upper() == "B" for m in matches):
            first = matches[0]
            prompt, q_media = _extract_media(rest[:first.start()], inline_images, subject, preserve_newlines=True)
            option_entries = []
            for i, match in enumerate(matches[:4]):
                end = matches[i + 1].start() if i + 1 < min(4, len(matches)) else len(rest)
                option_entries.append({
                    "letter": match.group(2).upper(),
                    "header": match.group(0),
                    "header_marked": bool(match.group(1) or match.group(3) or match.group(4)),
                    "text": rest[match.end():end].strip(),
                })
            marked_index = _marked_option_index(block, option_entries)
            if marked_index is None:
                marked_header = [i for i, opt in enumerate(option_entries) if opt["header_marked"]]
                if len(marked_header) == 1:
                    marked_index = marked_header[0]
            if q_num in mcq_key:
                answer_index, missing = mcq_key[q_num], False
            elif marked_index is not None:
                answer_index, missing = marked_index, False
            else:
                answer_index, missing = 0, True

            options, option_media = [], []
            for entry in option_entries:
                raw = re.sub(r"\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR):[^\]]+\]\]", "", entry["text"])
                raw = re.sub(rf"^\s*[{re.escape(_MARKS)}]\s*", "", raw)
                raw = re.sub(rf"[{re.escape(_MARKS)}]\s*$", "", raw)
                opt_text, opt_media = _extract_media(raw, inline_images, subject)
                options.append(opt_text or ("Hình ảnh" if opt_media else ""))
                option_media.append(opt_media[0] if opt_media else {"type": "none", "url": ""})

            q_obj = {
                "type": "multiple", "level": "", "prompt": prompt,
                "options": options, "answer": answer_index,
                "missingAnswer": missing, "explanation": explanation,
            }
            if q_media:
                q_obj["media"] = q_media[0]
            if any(m["type"] == "image" for m in option_media):
                q_obj["optionMedia"] = option_media
            questions.append(q_obj)
            continue

        # Short-answer and essay questions. A separate Part III answer key or an
        # inline 'Đáp án: ...' line is recognized without confusing it with prose.
        rest_clean = re.sub(r"\[\[(?:MARKED|OPTSTYLE|RUNSTYLE|STAR):[^\]]+\]\]", "", rest).strip()
        short_inline = re.search(r"(?:^|\n|\s+)(?:ĐÁP\s*ÁN|ĐS|KQ|KẾT\s*QUẢ)\s*[:.\-–]\s*([+\-−]?\d+(?:[.,/]\d+)?)\s*$", rest_clean, re.I)
        short_answer = short_inline.group(1).replace("−", "-") if short_inline else short_key.get(q_num, "")
        if short_inline:
            rest_clean = rest_clean[:short_inline.start()].strip()
        is_short = bool(short_answer) or sec_hint == "short"
        prompt, q_media = _extract_media(rest_clean, inline_images, subject, preserve_newlines=True)
        answer = short_answer if is_short else ""
        q_obj = {
            "type": "short" if is_short else "essay", "level": "", "prompt": prompt,
            "answer": answer, "explanation": explanation,
            "missingAnswer": bool(is_short and not answer),
        }
        if q_media:
            q_obj["media"] = q_media[0]
        questions.append(q_obj)

    return {"examTitle": exam_title, "subject": subject, "questions": questions}
