"""Optional local Python parser service for Quiz Craft.

The browser's offline importer still works without this service. This API is a
separate local helper for workflows that explicitly call http://127.0.0.1:8765.
It only binds to loopback and accepts CORS requests from localhost/127.0.0.1.
"""
from __future__ import annotations

import os
import sys
import json
import base64
from pathlib import Path
from urllib.parse import urlsplit
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from qc_parser.docx_reader import parse_docx
from qc_parser.pdf_reader import parse_pdf
from qc_parser.exam_splitter import split_exam_to_json

MAX_FILE_BYTES = 48 * 1024 * 1024
MAX_REQUEST_BYTES = 68 * 1024 * 1024


def convert_file_bytes(file_bytes: bytes, filename: str) -> dict:
    if len(file_bytes) > MAX_FILE_BYTES:
        raise ValueError("Tệp quá lớn. Giới hạn hiện tại là 48 MB.")
    ext = Path(filename).suffix.lower()
    if ext == ".docx":
        raw = parse_docx(file_bytes, filename)
    elif ext == ".pdf":
        raw = parse_pdf(file_bytes, filename)
    elif ext == ".txt":
        raw = {"text": file_bytes.decode("utf-8-sig", errors="replace"), "inline_images": {}, "title": Path(filename).stem}
    else:
        raise ValueError(f"Chưa hỗ trợ định dạng {ext}. Chỉ nhận .docx, .pdf, .txt")
    result = split_exam_to_json(raw["text"], raw.get("inline_images", {}), raw.get("title", Path(filename).stem))
    if not result.get("questions"):
        raise ValueError("Không tìm thấy câu hỏi. Kiểm tra tài liệu có tiêu đề dạng 'Câu 1:' và các phương án A/B/C/D không.")
    return result


def _is_local_origin(origin: str) -> bool:
    if not origin:
        return True  # local command-line calls do not send Origin
    try:
        parsed = urlsplit(origin)
        return parsed.scheme in ("http", "https") and parsed.hostname in ("127.0.0.1", "localhost", "::1")
    except Exception:
        return False


class LocalApiHandler(BaseHTTPRequestHandler):
    server_version = "QuizCraftLocalParser/1.2"

    def _send_json(self, code: int, payload: dict):
        # CORS preflight is a bodyless 204 response; sending a JSON Content-Length
        # without a body can make browsers wait or reject the local parser call.
        body = b"" if code == 204 else json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        origin = self.headers.get("Origin", "")
        if origin and _is_local_origin(origin):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if code != 204:
            self.wfile.write(body)

    def do_OPTIONS(self):
        origin = self.headers.get("Origin", "")
        if origin and not _is_local_origin(origin):
            return self._send_json(403, {"ok": False, "error": "Chỉ chấp nhận trang chạy trên localhost."})
        self._send_json(204, {})

    def do_GET(self):
        if self.path == "/ping":
            if self.headers.get("Origin") and not _is_local_origin(self.headers.get("Origin", "")):
                return self._send_json(403, {"ok": False, "error": "Origin không được phép."})
            return self._send_json(200, {"ok": True, "version": "1.2", "maxFileBytes": MAX_FILE_BYTES, "formats": ["docx", "pdf", "txt"]})
        self._send_json(404, {"ok": False, "error": "Not found"})

    def do_POST(self):
        origin = self.headers.get("Origin", "")
        if origin and not _is_local_origin(origin):
            return self._send_json(403, {"ok": False, "error": "Chỉ chấp nhận trang chạy trên localhost."})
        if self.path != "/parse":
            return self._send_json(404, {"ok": False, "error": "Not found"})
        try:
            length = int(self.headers.get("Content-Length", 0))
            if length <= 0:
                return self._send_json(400, {"ok": False, "error": "Thiếu dữ liệu gửi lên."})
            if length > MAX_REQUEST_BYTES:
                return self._send_json(413, {"ok": False, "error": "Yêu cầu quá lớn. Giới hạn tệp là 48 MB."})
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            encoded = payload.get("base64", "")
            if not isinstance(encoded, str) or len(encoded) > MAX_REQUEST_BYTES:
                return self._send_json(400, {"ok": False, "error": "Dữ liệu tệp không hợp lệ."})
            try:
                file_bytes = base64.b64decode(encoded, validate=True)
            except Exception:
                return self._send_json(400, {"ok": False, "error": "Dữ liệu Base64 bị lỗi."})
            filename = Path(str(payload.get("filename") or "exam.docx")).name
            result = convert_file_bytes(file_bytes, filename)
            self._send_json(200, {"ok": True, "data": result})
        except Exception as err:
            self._send_json(400, {"ok": False, "error": str(err)})

    def log_message(self, fmt, *args):
        print(f"[QuizCraft-Python] {args[0]}")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        for arg in sys.argv[1:]:
            path = Path(arg)
            targets = [path] if path.is_file() else [f for f in path.rglob("*") if f.suffix.lower() in (".docx", ".pdf", ".txt")]
            for file in targets:
                result = convert_file_bytes(file.read_bytes(), file.name)
                output = file.with_suffix(".quizcraft.json")
                output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
                print(f"✅ {file.name} -> {output.name} ({len(result['questions'])} câu)")
    else:
        print("🐍 Quiz Craft Python Parser v1.2")
        print("Địa chỉ: http://127.0.0.1:8765 | Chỉ nhận kết nối cục bộ")
        print("Hỗ trợ: DOCX / PDF / TXT | Giới hạn tệp 48 MB")
        ThreadingHTTPServer(("127.0.0.1", 8765), LocalApiHandler).serve_forever()
