"""Adaptive Vietnamese PDF spelling repair and subject-aware notation predictor."""
from __future__ import annotations

import re
import unicodedata
from collections import Counter

_TONE_MARKS = set("\u0300\u0301\u0303\u0309\u0323")
_ONSETS = (
    "ngh", "ng", "nh", "ch", "tr", "th", "ph", "kh", "gh", "gi", "qu",
    "b", "c", "d", "đ", "g", "h", "k", "l", "m", "n", "p", "q", "r", "s", "t", "v", "x",
)
_VOWELS = set("aeiouyăâêôơư")
_SUB_DIGITS = str.maketrans("0123456789", "₀₁₂₃₄₅₆₇₈₉")
_NUM = r"[+\-−∞]?\d*(?:[.,]\d+)?|-\s*∞|\+\s*∞"


def _strip_tones(word: str) -> str:
    nfd = unicodedata.normalize("NFD", word)
    return unicodedata.normalize("NFC", "".join(ch for ch in nfd if ch not in _TONE_MARKS))


def _tone_count(word: str) -> int:
    nfd = unicodedata.normalize("NFD", word)
    return sum(1 for ch in nfd if ch in _TONE_MARKS)


def _vowel_runs(word: str) -> int:
    base = _strip_tones(word.lower())
    return len(re.findall(r"[aeiouyăâêôơư]+", base))


def _is_valid_vi_syllable(word: str) -> bool:
    w = word.lower()
    if not w or not re.fullmatch(r"[a-zà-ỹđ]+", w):
        return False
    if _tone_count(w) > 1:
        return False
    # Ngoại lệ hợp lệ cho "qu..." và "gi..." (u/i thuộc âm đầu)
    core = _strip_tones(w)
    if core.startswith("qu") and len(core) > 2 and core[2] in _VOWELS:
        core = "q" + core[2:]
    elif core.startswith("gi") and len(core) > 2 and core[2] in _VOWELS:
        core = "g" + core[2:]
    runs = re.findall(r"[aeiouyăâêôơư]+", core)
    return len(runs) == 1 and len(runs[0]) <= 3


def _build_lexicon(text: str) -> tuple[Counter[str], Counter[tuple[str, str]]]:
    tokens = re.findall(r"[A-Za-zÀ-ỹđĐ]+", text)
    uni: Counter[str] = Counter()
    bi: Counter[tuple[str, str]] = Counter()
    valid_flags = [_is_valid_vi_syllable(t) for t in tokens]
    for t, ok in zip(tokens, valid_flags):
        if ok:
            uni[t.lower()] += 1
    for i in range(len(tokens) - 1):
        if valid_flags[i] and valid_flags[i + 1]:
            bi[(tokens[i].lower(), tokens[i + 1].lower())] += 1
    return uni, bi


def _match_case(src: str, target: str) -> str:
    if src.isupper():
        return target.upper()
    if src[:1].isupper():
        return target[:1].upper() + target[1:]
    return target


def _split_glued_word(word: str, uni: Counter[str], bi: Counter[tuple[str, str]]) -> str:
    """Tách từ bị PDF dính liền (vd: 'đồthị', 'trịcực', 'nhỏnh') bằng DP có chấm điểm."""
    low = word.lower()
    if len(low) < 4 or _is_valid_vi_syllable(low):
        return word
    # Bỏ qua từ tiếng Anh / thuật ngữ thuần ASCII không dấu
    if low.isascii():
        return word

    n = len(low)
    best: list[tuple[float, list[str]] | None] = [None] * (n + 1)
    best[0] = (0.0, [])

    for i in range(n):
        cur = best[i]
        if cur is None:
            continue
        cur_score, cur_parts = cur
        for j in range(i + 1, min(n, i + 7) + 1):
            piece = low[i:j]
            if not _is_valid_vi_syllable(piece):
                continue
            score = 1.0 + min(uni[piece], 20) * 0.25
            if cur_parts:
                pair_freq = bi[(cur_parts[-1], piece)]
                if pair_freq > 0:
                    score += 2.5 + min(pair_freq, 10) * 0.3
            cand = cur_score + score
            prev = best[j]
            if prev is None or cand > prev[0]:
                best[j] = (cand, cur_parts + [piece])

    ans = best[n]
    if ans and len(ans[1]) >= 2:
        return _match_case(word, " ".join(ans[1]))
    return word


def _merge_broken_syllables(line: str, uni: Counter[str]) -> str:
    """Ghép âm tiết bị PDF bẻ đôi (vd: 's ố' -> 'số', 'Đ ường' -> 'Đường', 'nh ất' -> 'nhất')."""
    parts = re.split(r"(\s+)", line)
    out: list[str] = []
    i = 0
    while i < len(parts):
        tok = parts[i]
        if (
            i + 2 < len(parts)
            and parts[i + 1].isspace()
            and re.fullmatch(r"[A-Za-zÀ-ỹđĐ]+", tok)
            and re.fullmatch(r"[A-Za-zÀ-ỹđĐ]+", parts[i + 2])
        ):
            a, b = tok, parts[i + 2]
            al, bl = a.lower(), b.lower()
            merged = al + bl
            onset_broken = al in _ONSETS and _is_valid_vi_syllable(merged) and (
                _tone_count(bl) >= 1 or uni[merged] > 0 or len(bl) >= 2
            )
            mid_broken = (
                not _is_valid_vi_syllable(al)
                and _is_valid_vi_syllable(merged)
                and (uni[merged] > 0 or _tone_count(merged) >= 1)
            )
            if onset_broken or mid_broken:
                out.append(_match_case(a, merged))
                i += 3
                continue
        out.append(tok)
        i += 1
    return "".join(out)


def _predict_notation(text: str, subject: str) -> str:
    s = text
    # Tách chữ cái dính sát ngay trước dấu mở ngoặc: "khoảng(-2; 2)" -> "khoảng (-2; 2)"
    s = re.sub(r"([A-Za-zÀ-ỹđĐ])\(", r"\1 (", s)

    if subject in ("math", "phys", "auto"):
        s = re.sub(
            rf"\b(đoạn)\s+(?!\[|\()({_NUM})\s*;\s*({_NUM})(?!\]|\))",
            r"\1 [\2; \3]",
            s,
            flags=re.I,
        )
        s = re.sub(
            rf"\b(khoảng)\s+(?!\[|\()({_NUM})\s*;\s*({_NUM})(?!\]|\))",
            r"\1 (\2; \3)",
            s,
            flags=re.I,
        )
        s = re.sub(
            r"\b(tọa\s+độ(?:\s+điểm)?(?:\s+[A-Z])?|điểm\s+[A-Z]|vectơ\s+[a-zA-Z])\s+(?!\()([+\-−]?\d+(?:\.\d+)?)\s*([,;])\s*([+\-−]?\d+(?:\.\d+)?)(?:\s*([,;])\s*([+\-−]?\d+(?:\.\d+)?))?(?!\))",
            lambda m: (
                f"{m.group(1)} ({m.group(2)}{m.group(3)} {m.group(4)}{m.group(5)} {m.group(6)})"
                if m.group(6) is not None
                else f"{m.group(1)} ({m.group(2)}{m.group(3)} {m.group(4)})"
            ),
            s,
            flags=re.I,
        )
        s = re.sub(r"\(\s*([^()]+?)\s*\)\s*/\s*\(\s*([^()]+?)\s*\)", r"(\1)/(\2)", s)

    if subject == "chem":
        s = re.sub(
            r"\b([A-Z][a-z]?(?:\d+)?(?:\([A-Za-z0-9]+\)\d*)+|[A-Z][a-z]?\d+(?:[A-Z][a-z]?\d*)*)\b",
            lambda m: m.group(0).translate(_SUB_DIGITS),
            s,
        )

    return s


def fix_vi_pdf_text_and_math(text: str, subject: str = "auto") -> str:
    if not text:
        return ""
    raw = str(text)
    uni, bi = _build_lexicon(raw)

    repaired_lines = []
    for line in raw.splitlines():
        merged = _merge_broken_syllables(line, uni)
        split_fixed = re.sub(
            r"[A-Za-zÀ-ỹđĐ]{4,}",
            lambda m: _split_glued_word(m.group(0), uni, bi),
            merged,
        )
        repaired_lines.append(re.sub(r"[ \t]{2,}", " ", split_fixed).strip())

    joined = "\n".join(repaired_lines)
    return _predict_notation(joined, subject).strip()
