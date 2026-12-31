#!/usr/bin/env python3
"""Public mail endpoint for the Joy Scent contact and inquiry forms."""

from __future__ import annotations

import json
import os
import time
from collections import defaultdict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

from mail import clean_submission, load_env_file, send_inquiry_emails, smtp_configured

RATE_WINDOW = 600
RATE_LIMIT = 8
HITS: dict[str, deque] = defaultdict(deque)


def allowed_origins() -> set[str]:
    load_env_file()
    raw = os.environ.get(
        "ALLOWED_ORIGINS",
        "https://joyscent.com.tr,https://www.joyscent.com.tr,https://awfkk.github.io,http://127.0.0.1:8765,http://localhost:8765",
    )
    return {item.strip() for item in raw.split(",") if item.strip()}


def client_ip(handler: BaseHTTPRequestHandler) -> str:
    forwarded = handler.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return handler.client_address[0]


def rate_limited(ip: str) -> bool:
    now = time.time()
    hits = HITS[ip]
    while hits and now - hits[0] > RATE_WINDOW:
        hits.popleft()
    if len(hits) >= RATE_LIMIT:
        return True
    hits.append(now)
    return False


class MailHandler(BaseHTTPRequestHandler):
    server_version = "JoyScentMail/1.0"

    def log_message(self, format, *args):
        print("[%s] %s" % (self.log_date_time_string(), format % args))

    def origin_allowed(self) -> str:
        origin = self.headers.get("Origin", "")
        if origin and origin in allowed_origins():
            return origin
        return ""

    def send_cors(self) -> None:
        origin = self.origin_allowed()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept")

    def send_json(self, status: int, payload: dict) -> None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_cors()
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_cors()
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path in {"/", "/health"}:
            self.send_json(200, {"ok": True, "mail": smtp_configured()})
            return
        self.send_json(404, {"error": "Not found"})

    def do_POST(self):
        path = urlparse(self.path).path
        if path != "/api/inquiries":
            self.send_json(404, {"error": "Not found"})
            return
        origin = self.headers.get("Origin", "")
        if origin and origin not in allowed_origins():
            self.send_json(403, {"error": "Origin not allowed"})
            return
        if rate_limited(client_ip(self)):
            self.send_json(429, {"error": "Too many requests"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length else b"{}"
            payload = json.loads(raw.decode("utf-8") or "{}")
            if not isinstance(payload, dict):
                raise ValueError("JSON object required")
            values = clean_submission(payload)
            if not smtp_configured():
                self.send_json(503, {"error": "Mail is not configured"})
                return
            send_inquiry_emails(values)
            self.send_json(200, {"ok": True})
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
        except Exception:
            self.send_json(502, {"error": "The inquiry could not be emailed"})


def main() -> None:
    load_env_file()
    host = os.environ.get("MAIL_HOST", "127.0.0.1")
    port = int(os.environ.get("MAIL_PORT", "8787") or "8787")
    server = ThreadingHTTPServer((host, port), MailHandler)
    print(f"Joy Scent mail endpoint: http://{host}:{port}/api/inquiries")
    server.serve_forever()


if __name__ == "__main__":
    main()
