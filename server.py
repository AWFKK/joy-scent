#!/usr/bin/env python3
"""Local-only Joy Scent server. Serves the site and JSON admin APIs."""

from __future__ import annotations

import hashlib
import json
import mimetypes
import os
import secrets
import threading
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

import subprocess

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
UPLOADS = ROOT / "assets" / "uploads"
HOST = "127.0.0.1"
PORT = 8765
LOCK = threading.Lock()
SESSIONS: dict[str, float] = {}

DATA_FILES = {
    "site": DATA / "site.json",
    "products": DATA / "products.json",
    "quotations": DATA / "quotations.json",
    "inquiries": DATA / "inquiries.json",
    "orders": DATA / "orders.json",
    "settings": DATA / "settings.json",
}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def read_json(name: str):
    path = DATA_FILES[name]
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def write_json(name: str, payload) -> None:
    path = DATA_FILES[name]
    tmp = path.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    tmp.replace(path)


def hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120000).hex()


def ensure_settings() -> dict:
    path = DATA_FILES["settings"]
    if path.exists():
        return read_json("settings")
    salt = secrets.token_hex(16)
    settings = {
        "adminPasswordSalt": salt,
        "adminPasswordHash": hash_password("joyscent-local", salt),
        "currency": "TRY",
        "paymentMode": "local-test",
        "onlineSales": True,
    }
    write_json("settings", settings)
    return settings


def public_settings(settings: dict) -> dict:
    return {
        "currency": settings.get("currency", "TRY"),
        "paymentMode": settings.get("paymentMode", "local-test"),
        "onlineSales": bool(settings.get("onlineSales", True)),
    }


def public_product(product: dict) -> dict:
    price = product.get("price")
    has_price = isinstance(price, (int, float))
    return {
        "id": product["id"],
        "name": product.get("name", {}),
        "type": product.get("type", {}),
        "description": product.get("description", {}),
        "image": product.get("image", ""),
        "price": price if has_price else None,
        "showPrice": bool(product.get("showPrice", has_price)) and has_price,
        "forSale": bool(product.get("forSale", False)) and has_price,
        "quoteOnly": not (bool(product.get("forSale", False)) and has_price),
    }


class Handler(BaseHTTPRequestHandler):
    server_version = "JoyScentLocal/1.0"

    def log_message(self, format, *args):
        print("[%s] %s" % (self.log_date_time_string(), format % args))

    def do_GET(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        if path.startswith("/api/"):
            self.handle_api("GET", path, parsed)
            return
        self.serve_static(path)

    def do_POST(self):
        parsed = urlparse(self.path)
        self.handle_api("POST", unquote(parsed.path), parsed)

    def do_PUT(self):
        parsed = urlparse(self.path)
        self.handle_api("PUT", unquote(parsed.path), parsed)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        self.handle_api("DELETE", unquote(parsed.path), parsed)

    def handle_api(self, method: str, path: str, parsed) -> None:
        try:
            if path == "/api/bootstrap" and method == "GET":
                with LOCK:
                    payload = {
                        "site": read_json("site"),
                        "products": [public_product(item) for item in read_json("products")],
                        "settings": public_settings(ensure_settings()),
                    }
                self.send_json(200, payload)
                return

            if path == "/api/quotations" and method == "POST":
                body = self.read_json_body()
                quote = self.create_quotation(body)
                self.send_json(201, quote)
                return

            if path in {"/api/inquiry.php", "/api/inquiries"} and method == "POST":
                self.forward_inquiry_to_php()
                return

            if path == "/api/quotations/lookup" and method == "POST":
                body = self.read_json_body()
                quote = self.lookup_quotation(body)
                if not quote:
                    self.send_json(404, {"error": "Quotation not found"})
                    return
                self.send_json(200, self.public_quotation(quote))
                return

            if path == "/api/checkout" and method == "POST":
                body = self.read_json_body()
                order = self.create_order(body)
                self.send_json(201, order)
                return

            if path == "/api/admin/login" and method == "POST":
                body = self.read_json_body()
                token = self.login(body.get("password", ""))
                if not token:
                    self.send_json(401, {"error": "Invalid password"})
                    return
                self.send_json(200, {"token": token})
                return

            if path.startswith("/api/admin/"):
                if not self.require_admin():
                    return
                self.handle_admin(method, path)
                return

            self.send_json(404, {"error": "Not found"})
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
        except Exception as error:
            self.send_json(500, {"error": str(error)})

    def handle_admin(self, method: str, path: str) -> None:
        if path == "/api/admin/site" and method == "GET":
            with LOCK:
                self.send_json(200, read_json("site"))
            return
        if path == "/api/admin/site" and method == "PUT":
            body = self.read_json_body()
            if not isinstance(body, dict):
                raise ValueError("Site payload must be an object")
            with LOCK:
                write_json("site", body)
            self.send_json(200, {"ok": True})
            return
        if path == "/api/admin/products" and method == "GET":
            with LOCK:
                self.send_json(200, read_json("products"))
            return
        if path == "/api/admin/products" and method == "POST":
            product = self.normalize_product(self.read_json_body(), create=True)
            with LOCK:
                products = read_json("products")
                products.append(product)
                write_json("products", products)
            self.send_json(201, product)
            return
        if path.startswith("/api/admin/products/") and path.endswith("/image") and method == "POST":
            product_id = path.split("/")[4]
            image_path = self.save_upload(product_id)
            with LOCK:
                products = read_json("products")
                product = next((item for item in products if item["id"] == product_id), None)
                if not product:
                    self.send_json(404, {"error": "Product not found"})
                    return
                product["image"] = image_path
                write_json("products", products)
            self.send_json(200, product)
            return
        if path.startswith("/api/admin/products/") and method == "PUT":
            product_id = path.rsplit("/", 1)[-1]
            incoming = self.normalize_product(self.read_json_body(), create=False)
            with LOCK:
                products = read_json("products")
                for index, item in enumerate(products):
                    if item["id"] == product_id:
                        incoming["id"] = product_id
                        incoming["image"] = incoming.get("image") or item.get("image", "")
                        products[index] = incoming
                        write_json("products", products)
                        self.send_json(200, incoming)
                        return
            self.send_json(404, {"error": "Product not found"})
            return
        if path.startswith("/api/admin/products/") and method == "DELETE":
            product_id = path.rsplit("/", 1)[-1]
            with LOCK:
                products = read_json("products")
                next_products = [item for item in products if item["id"] != product_id]
                if len(next_products) == len(products):
                    self.send_json(404, {"error": "Product not found"})
                    return
                write_json("products", next_products)
            self.send_json(200, {"ok": True})
            return
        if path == "/api/admin/quotations" and method == "GET":
            with LOCK:
                self.send_json(200, read_json("quotations"))
            return
        if path == "/api/admin/inquiries" and method == "GET":
            with LOCK:
                self.send_json(200, read_json("inquiries"))
            return
        if path.startswith("/api/admin/quotations/") and path.endswith("/reply") and method == "POST":
            quote_id = path.split("/")[4]
            body = self.read_json_body()
            reply = str(body.get("reply", "")).strip()
            if not reply:
                raise ValueError("Reply is required")
            with LOCK:
                quotations = read_json("quotations")
                quote = next((item for item in quotations if item["id"] == quote_id), None)
                if not quote:
                    self.send_json(404, {"error": "Quotation not found"})
                    return
                quote["reply"] = reply
                quote["status"] = "replied"
                quote["repliedAt"] = now_iso()
                write_json("quotations", quotations)
            self.send_json(200, quote)
            return
        if path == "/api/admin/orders" and method == "GET":
            with LOCK:
                self.send_json(200, read_json("orders"))
            return
        if path == "/api/admin/settings" and method == "GET":
            with LOCK:
                settings = ensure_settings()
            self.send_json(200, public_settings(settings))
            return
        if path == "/api/admin/settings" and method == "PUT":
            body = self.read_json_body()
            with LOCK:
                settings = ensure_settings()
                if "currency" in body:
                    settings["currency"] = str(body["currency"])
                if "onlineSales" in body:
                    settings["onlineSales"] = bool(body["onlineSales"])
                if body.get("password"):
                    salt = secrets.token_hex(16)
                    settings["adminPasswordSalt"] = salt
                    settings["adminPasswordHash"] = hash_password(str(body["password"]), salt)
                write_json("settings", settings)
            self.send_json(200, public_settings(settings))
            return
        self.send_json(404, {"error": "Not found"})

    def create_quotation(self, body: dict) -> dict:
        name = str(body.get("name", "")).strip()
        email = str(body.get("email", "")).strip()
        phone = str(body.get("phone", "")).strip()
        reach = str(body.get("reach", "")).strip() or email or phone
        if not name or not reach:
            raise ValueError("Name and contact are required")
        quote = {
            "id": "q-" + uuid.uuid4().hex[:10],
            "createdAt": now_iso(),
            "status": "new",
            "name": name,
            "company": str(body.get("company", "")).strip(),
            "email": email,
            "phone": phone,
            "address": str(body.get("address", "")).strip(),
            "sector": str(body.get("sector", "")).strip(),
            "area": str(body.get("area", "")).strip(),
            "quantity": str(body.get("quantity", "")).strip(),
            "kind": "quotation",
            "reach": reach,
            "message": str(body.get("message", "")).strip(),
            "productId": str(body.get("productId", "")).strip(),
            "scentId": str(body.get("scentId", "")).strip(),
            "reply": "",
            "repliedAt": "",
        }
        with LOCK:
            quotations = read_json("quotations")
            quotations.insert(0, quote)
            write_json("quotations", quotations)
        return self.public_quotation(quote)

    def create_inquiry(self, body: dict) -> dict:
        name = str(body.get("name", "")).strip()
        email = str(body.get("email", "")).strip()
        phone = str(body.get("phone", "")).strip()
        message = str(body.get("message", "")).strip()
        if not name or not email or not phone or not message:
            raise ValueError("Name, email, phone, and question are required")
        inquiry = {
            "id": "i-" + uuid.uuid4().hex[:10],
            "createdAt": now_iso(),
            "status": "new",
            "kind": "inquiry",
            "name": name,
            "company": str(body.get("company", "")).strip(),
            "email": email,
            "phone": phone,
            "message": message,
        }
        with LOCK:
            inquiries = read_json("inquiries")
            inquiries.insert(0, inquiry)
            write_json("inquiries", inquiries)
        return {"id": inquiry["id"], "status": inquiry["status"], "createdAt": inquiry["createdAt"]}

    def lookup_quotation(self, body: dict):
        quote_id = str(body.get("id", "")).strip()
        reach = str(body.get("reach", "")).strip().lower()
        with LOCK:
            quotations = read_json("quotations")
        for quote in quotations:
            if quote["id"] == quote_id and quote.get("reach", "").strip().lower() == reach:
                return quote
        return None

    def public_quotation(self, quote: dict) -> dict:
        return {
            "id": quote["id"],
            "status": quote["status"],
            "createdAt": quote["createdAt"],
            "reply": quote.get("reply", ""),
            "repliedAt": quote.get("repliedAt", ""),
        }

    def create_order(self, body: dict) -> dict:
        settings = public_settings(ensure_settings())
        if not settings["onlineSales"]:
            raise ValueError("Online sales are turned off")
        items = body.get("items") or []
        if not items:
            raise ValueError("Cart is empty")
        customer = body.get("customer") or {}
        name = str(customer.get("name", "")).strip()
        reach = str(customer.get("reach", "")).strip()
        if not name or not reach:
            raise ValueError("Name and contact are required")

        with LOCK:
            products = {item["id"]: item for item in read_json("products")}
            order_items = []
            total = 0.0
            for item in items:
                product = products.get(item.get("id"))
                quantity = int(item.get("quantity") or 0)
                public = public_product(product) if product else None
                if not public or not public["forSale"] or quantity < 1:
                    raise ValueError("One or more products cannot be purchased online")
                line_total = float(public["price"]) * quantity
                total += line_total
                order_items.append(
                    {
                        "id": public["id"],
                        "name": public["name"],
                        "quantity": quantity,
                        "price": public["price"],
                        "lineTotal": line_total,
                    }
                )
            order = {
                "id": "o-" + uuid.uuid4().hex[:10],
                "createdAt": now_iso(),
                "status": "paid-local-test",
                "paymentMode": settings["paymentMode"],
                "currency": settings["currency"],
                "customer": {
                    "name": name,
                    "company": str(customer.get("company", "")).strip(),
                    "reach": reach,
                    "address": str(customer.get("address", "")).strip(),
                },
                "items": order_items,
                "total": round(total, 2),
            }
            orders = read_json("orders")
            orders.insert(0, order)
            write_json("orders", orders)
        return order

    def normalize_product(self, body: dict, create: bool) -> dict:
        name = body.get("name") or {}
        if not isinstance(name, dict) or not (name.get("tr") or name.get("en")):
            raise ValueError("Product name is required")
        price = body.get("price", None)
        if price in ("", None):
            price = None
        else:
            price = float(price)
            if price < 0:
                raise ValueError("Price cannot be negative")
        show_price = bool(body.get("showPrice")) and price is not None
        for_sale = bool(body.get("forSale")) and price is not None
        return {
            "id": body.get("id") or ("p-" + uuid.uuid4().hex[:8]),
            "name": {"tr": str(name.get("tr", "")), "en": str(name.get("en", ""))},
            "type": {
                "tr": str((body.get("type") or {}).get("tr", "")),
                "en": str((body.get("type") or {}).get("en", "")),
            },
            "description": {
                "tr": str((body.get("description") or {}).get("tr", "")),
                "en": str((body.get("description") or {}).get("en", "")),
            },
            "image": str(body.get("image", "")),
            "price": price,
            "showPrice": show_price,
            "forSale": for_sale,
        }

    def save_upload(self, product_id: str) -> str:
        content_type = self.headers.get("Content-Type", "")
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 6_000_000:
            raise ValueError("Image is missing or too large")
        raw = self.rfile.read(length)
        if "multipart/form-data" not in content_type:
            raise ValueError("Expected an image upload")
        boundary = content_type.split("boundary=")[-1].encode("utf-8")
        parts = raw.split(b"--" + boundary)
        file_bytes = b""
        filename = "upload.jpg"
        for part in parts:
            if b"Content-Disposition" not in part or b"filename=" not in part:
                continue
            header, _, content = part.partition(b"\r\n\r\n")
            file_bytes = content.rstrip(b"\r\n")
            header_text = header.decode("utf-8", "ignore")
            if 'filename="' in header_text:
                filename = header_text.split('filename="', 1)[1].split('"', 1)[0]
            break
        if not file_bytes:
            raise ValueError("No image found in upload")
        ext = Path(filename).suffix.lower()
        if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
            raise ValueError("Use a JPG, PNG, or WEBP image")
        UPLOADS.mkdir(parents=True, exist_ok=True)
        safe_name = f"{product_id}-{uuid.uuid4().hex[:8]}{ext}"
        target = UPLOADS / safe_name
        target.write_bytes(file_bytes)
        return f"assets/uploads/{safe_name}"

    def login(self, password: str) -> str | None:
        with LOCK:
            settings = ensure_settings()
        expected = hash_password(password, settings["adminPasswordSalt"])
        if not secrets.compare_digest(expected, settings["adminPasswordHash"]):
            return None
        token = secrets.token_urlsafe(24)
        SESSIONS[token] = datetime.now(timezone.utc).timestamp()
        return token

    def require_admin(self) -> bool:
        header = self.headers.get("Authorization", "")
        token = header.replace("Bearer ", "").strip()
        if token and token in SESSIONS:
            return True
        self.send_json(401, {"error": "Admin login required"})
        return False

    def serve_static(self, path: str) -> None:
        if path == "/":
            path = "/index.html"
        if path in {"/admin", "/admin/"}:
            path = "/admin/index.html"
        if path == "/scent" or path.startswith("/scent/"):
            path = "/scent.html"
        if path in {"/pyramids", "/pyramids/"}:
            path = "/pyramids.html"
        if path in {"/sectors", "/sectors/", "/sektorler", "/sektorler/"}:
            path = "/sectors.html"
        if path in {"/story", "/story/", "/hikaye", "/hikaye/"}:
            path = "/story.html"
        if path in {"/finder", "/finder/", "/koku-bulucu", "/koku-bulucu/"}:
            path = "/finder.html"
        if path in {"/quote", "/quote/", "/teklif", "/teklif/"}:
            path = "/quote.html"
        if path in {"/inquiry", "/inquiry/", "/gorusme", "/gorusme/"}:
            path = "/inquiry.html"
        relative = path.lstrip("/")
        target = (ROOT / relative).resolve()
        if ROOT not in target.parents and target != ROOT:
            self.send_error(403)
            return
        if not target.exists() or not target.is_file():
            self.send_error(404)
            return
        content_type = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        file_size = target.stat().st_size
        start = 0
        end = file_size - 1 if file_size else 0
        status = 200
        range_header = self.headers.get("Range", "")
        if range_header.startswith("bytes=") and file_size:
            spec = range_header.split("=", 1)[1].split(",", 1)[0].strip()
            left, _, right = spec.partition("-")
            try:
                if left:
                    start = int(left)
                    end = int(right) if right else file_size - 1
                elif right:
                    start = max(file_size - int(right), 0)
                    end = file_size - 1
                if start < 0 or end < start or start >= file_size:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.end_headers()
                    return
                end = min(end, file_size - 1)
                status = 206
            except ValueError:
                start = 0
                end = file_size - 1
                status = 200
        length = 0 if file_size == 0 else end - start + 1
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(length))
        self.send_header("Accept-Ranges", "bytes")
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        with target.open("rb") as handle:
            handle.seek(start)
            remaining = length
            while remaining:
                chunk = handle.read(min(65536, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)

    def forward_inquiry_to_php(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length else b"{}"
        php = ROOT / "api" / "inquiry.php"
        result = subprocess.run(
            ["php", str(php)],
            input=raw,
            capture_output=True,
            cwd=str(ROOT),
            timeout=40,
        )
        body = result.stdout or b'{"error":"The inquiry could not be emailed"}'
        status = 200 if result.returncode == 0 else 502
        try:
            payload = json.loads(body.decode("utf-8"))
            if isinstance(payload, dict) and payload.get("error") and result.returncode != 0:
                status = 400 if "required" in str(payload.get("error")) or "valid" in str(payload.get("error")) else 502
        except json.JSONDecodeError:
            payload = {"error": "The inquiry could not be emailed"}
            status = 502
            body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length else b"{}"
        if not raw:
            return {}
        payload = json.loads(raw.decode("utf-8"))
        if not isinstance(payload, dict):
            raise ValueError("JSON object required")
        return payload

    def send_json(self, status: int, payload) -> None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)


def ensure_data_files() -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    UPLOADS.mkdir(parents=True, exist_ok=True)
    if not DATA_FILES["quotations"].exists():
        write_json("quotations", [])
    if not DATA_FILES["inquiries"].exists():
        write_json("inquiries", [])
    if not DATA_FILES["orders"].exists():
        write_json("orders", [])
    ensure_settings()


def main() -> None:
    ensure_data_files()
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Joy Scent local server: http://{HOST}:{PORT}")
    print(f"Admin panel: http://{HOST}:{PORT}/admin")
    server.serve_forever()


if __name__ == "__main__":
    main()
