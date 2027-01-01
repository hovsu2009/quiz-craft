"""Local API server nối bộ đọc DOCX/PDF của Quiz Craft vào Quiz Craft Study."""
from __future__ import annotations

import cgi
import json
import math
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# Đảm bảo import được các module parser hiện có của dự án
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

# Hỗ trợ cả trường hợp các file parser nằm ở thư mục gốc hoặc trong thư mục con (vd: backend/ hoặc importer/)
for sub in ("", "backend", "importer", "scripts", "server"):
    cand = os.path.join(BASE_DIR, sub) if sub else BASE_DIR
    if os.path.isdir(cand) and cand not in sys.path:
        sys.path.insert(0, cand)

from importer.docx_reader import parse_docx
from importer.pdf_reader import parse_pdf
from importer.exam_splitter import split_exam_to_json


def _chunk_questions_to_stages(questions: list[dict], roadmap_title: str, stage_count: int) -> list[dict]:
    if not questions:
        return []
    count = max(1, min(int(stage_count or 3), len(questions)))
    per_stage = math.ceil(len(questions) / count)
    stages = []
    for idx in range(count):
        chunk = questions[idx * per_stage : (idx + 1) * per_stage]
        if not chunk:
            break
        stages.append({
            "step": idx + 1,
            "title": f"{roadmap_title} - Chặng {idx + 1}",
            "questions": chunk,
        })
    return stages


class StudyImportHandler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, payload: dict):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        if self.path.startswith("/api/health"):
            self._send_json(200, {"ok": True, "service": "quiz-craft-study-importer"})
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if not self.path.startswith("/api/parse-exam"):
            self._send_json(404, {"error": "Endpoint không tồn tại"})
            return

        content_type = self.headers.get("Content-Type", "")
        if "multipart/form-data" not in content_type:
            self._send_json(400, {"error": "Yêu cầu phải gửi dạng multipart/form-data"})
            return

        form = cgi.FieldStorage(
            fp=self.rfile,
            headers=self.headers,
            environ={"REQUEST_METHOD": "POST", "CONTENT_TYPE": content_type},
        )
        file_item = form["file"] if "file" in form else None
        if file_item is None or not getattr(file_item, "file", None):
            self._send_json(400, {"error": "Chưa nhận được tệp .docx hoặc .pdf"})
            return

        filename = os.path.basename(file_item.filename or "exam.docx")
        ext = os.path.splitext(filename)[1].lower()
        file_bytes = file_item.file.read()
        custom_title = form.getvalue("roadmapTitle", "").strip()
        try:
            stage_count = int(form.getvalue("stageCount", "3") or 3)
        except ValueError:
            stage_count = 3

        try:
            if ext == ".docx":
                extracted = parse_docx(file_bytes, filename)  #
            elif ext == ".pdf":
                extracted = parse_pdf(file_bytes, filename)  #
            else:
                self._send_json(400, {"error": "Chỉ hỗ trợ tệp .docx hoặc .pdf"})
                return

            split_data = split_exam_to_json(  #
                extracted.get("text", ""),
                extracted.get("inline_images") or {},
                fallback_title=custom_title or extracted.get("title") or os.path.splitext(filename)[0],
            )
            questions = split_data.get("questions") or []
            if not questions:
                self._send_json(422, {"error": "Không tìm thấy câu hỏi hợp lệ trong tệp này."})
                return

            title = custom_title or split_data.get("examTitle") or os.path.splitext(filename)[0]
            stages = _chunk_questions_to_stages(questions, title, stage_count)
            missing_count = sum(1 for q in questions if q.get("missingAnswer"))

            self._send_json(200, {
                "format": "quiz-craft-study-roadmap",
                "version": 1,
                "roadmapTitle": title,
                "subject": split_data.get("subject", "auto"),
                "totalQuestions": len(questions),
                "missingAnswerCount": missing_count,
                "stages": stages,
            })
        except Exception as exc:
            self._send_json(500, {"error": str(exc)})


if __name__ == "__main__":
    host, port = "127.0.0.1", 8765
    print(f"Quiz Craft Study Importer đang chạy tại http://{host}:{port}")
    ThreadingHTTPServer((host, port), StudyImportHandler).serve_forever()
