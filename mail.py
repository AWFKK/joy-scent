"""SMTP delivery for Joy Scent contact and inquiry forms."""

from __future__ import annotations

import os
import re
import smtplib
from email.message import EmailMessage
from email.utils import formataddr, parseaddr
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
DEFAULT_TO = "info@joyscent.com.tr"


def load_env_file(path: Path | None = None) -> None:
    env_path = path or (ROOT / ".env")
    if not env_path.exists():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip("'").strip('"')
        if key and key not in os.environ:
            os.environ[key] = value


def smtp_configured() -> bool:
    load_env_file()
    return bool(os.environ.get("SMTP_HOST", "").strip())


def mail_recipient() -> str:
    load_env_file()
    return os.environ.get("MAIL_TO", DEFAULT_TO).strip() or DEFAULT_TO


def mail_from() -> str:
    load_env_file()
    address = os.environ.get("SMTP_FROM", "").strip() or mail_recipient()
    name = os.environ.get("MAIL_FROM_NAME", "Joy Scent").strip() or "Joy Scent"
    return formataddr((name, address))


def valid_email(value: str) -> bool:
    return bool(EMAIL_RE.match(value or ""))


def valid_phone(value: str) -> bool:
    digits = re.sub(r"\D", "", value or "")
    return 7 <= len(digits) <= 15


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


def notification_message(values: dict) -> EmailMessage:
    label = form_label(values)
    recipient = mail_recipient()
    message = EmailMessage()
    message["Subject"] = f"Joy Scent {label}: {values['name']}"
    message["From"] = mail_from()
    message["To"] = recipient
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
                mail_recipient(),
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
                mail_recipient(),
            ]
        )
    message["From"] = mail_from()
    message["To"] = values["email"]
    message["Reply-To"] = mail_recipient()
    message.set_content(body)
    return message


def send_smtp(message: EmailMessage) -> None:
    load_env_file()
    host = os.environ.get("SMTP_HOST", "").strip()
    if not host:
        raise RuntimeError("SMTP_HOST is not set")
    port = int(os.environ.get("SMTP_PORT", "587") or "587")
    user = os.environ.get("SMTP_USER", "").strip()
    password = os.environ.get("SMTP_PASSWORD", "")
    mode = os.environ.get("SMTP_TLS", "starttls").strip().lower() or "starttls"
    if mode == "ssl":
        client = smtplib.SMTP_SSL(host, port, timeout=20)
    else:
        client = smtplib.SMTP(host, port, timeout=20)
        client.ehlo()
        if mode == "starttls":
            client.starttls()
            client.ehlo()
    try:
        if user:
            client.login(user, password)
        client.send_message(message)
    finally:
        client.quit()


def send_inquiry_emails(values: dict) -> None:
    if values.get("website"):
        return
    _, from_address = parseaddr(mail_from())
    if not valid_email(from_address):
        raise RuntimeError("SMTP_FROM must be a valid email address")
    send_smtp(notification_message(values))
    send_smtp(auto_reply_message(values))
