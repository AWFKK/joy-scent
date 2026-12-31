#!/usr/bin/env python3
"""Send Joy Scent form mail from GitHub Actions using repository secrets."""

from __future__ import annotations

import json
import os
import re
import smtplib
import socket
import sys
from email.message import EmailMessage
from email.utils import formataddr, parseaddr

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def required_env(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise RuntimeError(f"{name} is not set")
    return value


def valid_email(value: str) -> bool:
    return bool(EMAIL_RE.match(value or ""))


def valid_phone(value: str) -> bool:
    digits = re.sub(r"\D", "", value or "")
    return 7 <= len(digits) <= 15


def load_payload() -> dict:
    raw = os.environ.get("DISPATCH_PAYLOAD", "").strip()
    if not raw:
        raise ValueError("DISPATCH_PAYLOAD is empty")
    payload = json.loads(raw)
    if not isinstance(payload, dict):
        raise ValueError("DISPATCH_PAYLOAD must be a JSON object")
    nested = payload.get("client_payload")
    if isinstance(nested, dict) and not payload.get("email"):
        return nested
    return payload


def clean_submission(body: dict) -> dict:
    values = {
        "name": str(body.get("name", "")).strip(),
        "company": str(body.get("company", "")).strip(),
        "email": str(body.get("email", "")).strip(),
        "phone": str(body.get("phone", "")).strip(),
        "message": str(body.get("message", "")).strip(),
        "kind": str(body.get("kind", "inquiry")).strip() or "inquiry",
        "lang": str(body.get("lang", "tr")).strip().lower() or "tr",
        "website": str(body.get("website", "")).strip(),
    }
    if values["kind"] not in {"contact", "inquiry"}:
        values["kind"] = "inquiry"
    if values["lang"] not in {"tr", "en"}:
        values["lang"] = "tr"
    if values["website"]:
        return values
    if not values["name"] or not values["email"] or not values["phone"] or not values["message"]:
        raise ValueError("Name, email, phone, and message are required")
    if not valid_email(values["email"]):
        raise ValueError("A valid email address is required")
    if not valid_phone(values["phone"]):
        raise ValueError("A valid phone number is required")
    if len(values["name"]) > 120 or len(values["company"]) > 160 or len(values["message"]) > 4000:
        raise ValueError("One of the fields is too long")
    return values


def form_label(values: dict) -> str:
    if values["kind"] == "contact":
        return "Contact" if values["lang"] == "en" else "İletişim"
    return "Inquiry" if values["lang"] == "en" else "Görüşme talebi"


def mail_from() -> str:
    address = required_env("SMTP_FROM")
    name = os.environ.get("MAIL_FROM_NAME", "Joy Scent").strip() or "Joy Scent"
    return formataddr((name, address))


def mail_to() -> str:
    return os.environ.get("MAIL_TO", "").strip() or "info@joyscent.com.tr"


def notification_message(values: dict) -> EmailMessage:
    label = form_label(values)
    message = EmailMessage()
    message["Subject"] = f"Joy Scent {label}: {values['name']}"
    message["From"] = mail_from()
    message["To"] = mail_to()
    message["Reply-To"] = values["email"]
    message.set_content(
        "\n".join(
            [
                f"Form: {label}",
                f"Name: {values['name']}",
                f"Company: {values['company'] or '-'}",
                f"Email: {values['email']}",
                f"Phone: {values['phone']}",
                "",
                values["message"],
            ]
        )
    )
    return message


def auto_reply_message(values: dict) -> EmailMessage:
    label = form_label(values)
    message = EmailMessage()
    if values["lang"] == "en":
        message["Subject"] = "Joy Scent — we received your query"
        body = "\n".join(
            [
                f"Hello {values['name']},",
                "",
                "We received your query / contact details. We'll get back to you soon.",
                "",
                f"Form: {label}",
                f"Email: {values['email']}",
                f"Phone: {values['phone']}",
                "",
                "Joy Scent",
                mail_to(),
            ]
        )
    else:
        message["Subject"] = "Joy Scent — talebiniz alındı"
        body = "\n".join(
            [
                f"Merhaba {values['name']},",
                "",
                "İletişim / görüşme bilgilerinizi aldık. En kısa sürede size dönüş yapacağız.",
                "",
                f"Form: {label}",
                f"E-posta: {values['email']}",
                f"Telefon: {values['phone']}",
                "",
                "Joy Scent",
                mail_to(),
            ]
        )
    message["From"] = mail_from()
    message["To"] = values["email"]
    message["Reply-To"] = mail_to()
    message.set_content(body)
    return message


def smtp_settings() -> tuple[str, int, str]:
    host = required_env("SMTP_HOST")
    port = int(os.environ.get("SMTP_PORT", "465") or "465")
    mode = os.environ.get("SMTP_TLS", "ssl").strip().lower() or "ssl"
    if mode not in {"ssl", "starttls"}:
        raise RuntimeError("SMTP_TLS must be ssl or starttls")
    try:
        socket.getaddrinfo(host, port)
    except Exception as error:
        raise RuntimeError(
            "SMTP_HOST does not resolve; set the GitHub secret SMTP_HOST to smtp.hostinger.com"
        ) from error
    return host, port, mode


def send_smtp(message: EmailMessage) -> None:
    host, port, mode = smtp_settings()
    user = required_env("SMTP_USER")
    password = os.environ.get("SMTP_PASSWORD", "")
    if not password:
        raise RuntimeError("SMTP_PASSWORD is not set")
    if mode == "ssl":
        client = smtplib.SMTP_SSL(host, port, timeout=20)
    else:
        client = smtplib.SMTP(host, port, timeout=20)
        client.ehlo()
        if mode == "starttls":
            client.starttls()
            client.ehlo()
    try:
        client.login(user, password)
        client.send_message(message)
    finally:
        client.quit()


def main() -> int:
    values = clean_submission(load_payload())
    if values.get("website"):
        print("Ignored honeypot submission")
        return 0
    _, from_address = parseaddr(mail_from())
    if not valid_email(from_address):
        raise RuntimeError("SMTP_FROM must be a valid email address")
    send_smtp(notification_message(values))
    send_smtp(auto_reply_message(values))
    print("Sent notification and auto-reply")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Mail send failed: {error}", file=sys.stderr)
        raise SystemExit(1)
