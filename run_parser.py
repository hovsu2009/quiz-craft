import os
import sys
import json
import base64
from pathlib import Path
from http.server import HTTPServer, BaseHTTPRequestHandler
from qc_parser.docx_reader import parse_docx
from qc_parser.pdf_reader import parse_pdf
from qc_parser.exam_splitter import split_exam_to_json


def convert_file_bytes(file_bytes: bytes, filename: str) -> dict:
    ext = Path(filename).suffix.lower()
    if ext == ".docx":
        raw = parse_docx(file_bytes, filename)
    elif ext == ".pdf":
        raw = parse_pdf(file_bytes, filename)
    elif ext == ".txt":
        raw = {"text": file_bytes.decode("utf-8", errors="ignore"), "inline_images": {}, "title": Path(filename).stem}
    else:
        raise ValueError(f"Chưa hỗ trợ định dạng {ext}. Chỉ nhận .docx, .pdf, .txt")
    return split_exam_to_json(raw["text"], raw["inline_images"], raw["title"])


class LocalApiHandler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(204, {})

    def do_GET(self):
        if self.path == "/ping":
            self._send_json(200, {"ok": True, "version": "1.0"})
        else:
            self._send_json(404, {"ok": False})

    def do_POST(self):
        if self.path != "/parse":
            return self._send_json(404, {"ok": False, "error": "Not found"})
        try:
            length = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            file_bytes = base64.b64decode(data.get("base64", ""))
            result = convert_file_bytes(file_bytes, data.get("filename", "exam.docx"))
            self._send_json(200, {"ok": True, "data": result})
        except Exception as err:
            self._send_json(400, {"ok": False, "error": str(err)})

    def log_message(self, fmt, *args):
        print(f"[QuizCraft-Python] {args[0]}")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        for arg in sys.argv[1:]:
            p = Path(arg)
            targets = [p] if p.is_file() else [f for f in p.rglob("*") if f.suffix.lower() in (".docx", ".pdf", ".txt")]
            for f in targets:
                res = convert_file_bytes(f.read_bytes(), f.name)
                out = f.with_suffix(".quizcraft.json")
                out.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
                print(f"✅ {f.name} -> {out.name} ({len(res['questions'])} câu)")
    else:
        print("🐍 Server Python Quiz Craft đang chạy tại http://127.0.0.1:8765 ...")
        HTTPServer(("127.0.0.1", 8765), LocalApiHandler).serve_forever()
