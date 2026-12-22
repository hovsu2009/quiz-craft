import re

SUB_MAP = str.maketrans({
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
    '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
    'a': 'ₐ', 'e': 'ₑ', 'h': 'ₕ', 'i': 'ᵢ', 'j': 'ⱼ',
    'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ', 'n': 'ₙ', 'o': 'ₒ',
    'p': 'ₚ', 'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'u': 'ᵤ',
    'v': 'ᵥ', 'x': 'ₓ'
})

SUP_MAP = str.maketrans({
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
    'a': 'ᵃ', 'b': 'ᵇ', 'c': 'ᶜ', 'd': 'ᵈ', 'e': 'ᵉ',
    'f': 'ᶠ', 'g': 'ᵍ', 'h': 'ʰ', 'i': 'ⁱ', 'j': 'ʲ',
    'k': 'ᵏ', 'l': 'ˡ', 'm': 'ᵐ', 'n': 'ⁿ', 'o': 'ᵒ',
    'p': 'ᵖ', 'r': 'ʳ', 's': 'ˢ', 't': 'ᵗ', 'u': 'ᵘ',
    'v': 'ᵛ', 'w': 'ʷ', 'x': 'ˣ', 'y': 'ʸ', 'z': 'ᶻ'
})


def detect_subject(text: str) -> str:
    low = text.lower()
    scores = {
        "chem": len(re.findall(r"(->|<=>|⇌|→|\bmol\b|hòa tan|đốt cháy|este|axit|bazơ|muối|polime|kim loại|dung dịch|kết tủa|naoh|hcl|h2so4|hno3|caco3)", low)),
        "phys": len(re.findall(r"(sóng|từ thông|dao động|con lắc|điện xoay chiều|mạch điện|tần số|bước sóng|vận tốc|gia tốc|công suất|điện trở|từ trường|điện trường|hạt nhân|phóng xạ|λ|ω|Ω|Φ)", text)),
        "math": len(re.findall(r"(hình chóp|lăng trụ|hàm số|đạo hàm|tích phân|nguyên hàm|logarit|phương trình|bất phương trình|tọa độ|vectơ|xác suất|tổ hợp|diện tích|thể tích|tam giác|đường tròn|mặt cầu|log|ln|lim|sin|cos|tan|cot|√)", low)),
        "bio": len(re.findall(r"(nhân đôi|phiên mã|dịch mã|gen|alen|nhiễm sắc thể|nst|quần thể|quần xã|hệ sinh thái|tiến hóa|adn|arn|protein|nguyên phân|giảm phân|đột biến|di truyền|quang hợp)", low)),
    }
    best = max(scores, key=scores.get)
    return best if scores[best] >= 2 else "auto"


def normalize_sci_text(text: str, subject: str = "auto") -> str:
    if not text:
        return ""
    s = str(text).replace("$", "")
    s = s.replace("<=>", "⇌").replace("<->", "⇌").replace("↔", "⇌")
    s = s.replace("->", "→").replace("=>", "⇒")
    s = s.replace("<=", "≤").replace(">=", "≥").replace("!=", "≠").replace("+-", "±")
    s = re.sub(r"(\d+(?:[.,]\d+)?)\s*oC\b", r"\1°C", s)
    s = re.sub(r"(\d+(?:[.,]\d+)?)\s*(?:do|o)\b", r"\1°", s, flags=re.I)
    s = re.sub(r"\b(sin|cos|tan|cot)\s+([2-9])\s*([a-zA-Zαβγφθ])", lambda m: f"{m.group(1)}{m.group(2).translate(SUP_MAP)} {m.group(3)}", s, flags=re.I)
    s = re.sub(r"\b([xyzat])\s+([2-9])\b", lambda m: m.group(1) + m.group(2).translate(SUP_MAP), s)
    s = re.sub(r"\(\s+", "(", s)
    s = re.sub(r"\s+\)", ")", s)
    s = re.sub(r"\s*;\s*", "; ", s)

    s = re.sub(r"\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}", r"(\1)/(\2)", s)
    s = re.sub(r"\\sqrt\[([^\]]+)\]\{([^{}]+)\}", r"\1√(\2)", s)
    s = re.sub(r"\\sqrt\{([^{}]+)\}", r"√(\1)", s)

    s = re.sub(r"_\(([^()]+)\)", lambda m: m.group(1).translate(SUB_MAP), s)
    s = re.sub(r"_([0-9a-zA-Z+-]+)", lambda m: m.group(1).translate(SUB_MAP), s)

    def _sup_repl(m):
        val = m.group(1)
        if len(val) == 1 or re.fullmatch(r"[0-9+-]+", val):
            return val.translate(SUP_MAP)
        return f"^({val})"

    s = re.sub(r"\^\(([^()]+)\)", _sup_repl, s)
    s = re.sub(r"\^([0-9a-zA-Z+-]+)", _sup_repl, s)

    if subject == "chem":
        def _chem_sub(m):
            prefix, nums = m.group(1), m.group(2)
            if prefix.lower().endswith("g") and m.start() >= 2 and s[m.start() - 2:m.start() + 1].lower() == "log":
                return m.group(0)
            return prefix + nums.translate(SUB_MAP)
        s = re.sub(r"([A-Za-z\)\]])(\d+)", _chem_sub, s)

    from .vn_spell_math import fix_vi_pdf_text_and_math

    return fix_vi_pdf_text_and_math(re.sub(r"[ \t]+", " ", s).strip(), subject)
