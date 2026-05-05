import os
import re
import sqlite3
import secrets
import hashlib
import hmac
import smtplib
from datetime import datetime, timedelta
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from pathlib import Path

import requests
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from backend.app.domain.schemas import (
    LoginRequest,
    RequestOtpRequest,
    VerifyOtpLoginRequest,
    ResetPasswordRequest,
    AuthResponse,
)

try:
    from dotenv import load_dotenv
    BASE_DIR = Path(__file__).resolve().parents[1]   # backend/
    load_dotenv(BASE_DIR / ".env")
except Exception:
    pass

router = APIRouter(prefix="/auth", tags=["Auth"])
security = HTTPBearer()

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
AUTH_DB_PATH = DATA_DIR / "auth.db"

OTP_EXPIRY_MINUTES = 5
OTP_MAX_ATTEMPTS = 5

ACTIVE_TOKENS = {}


def get_connection():
    conn = sqlite3.connect(AUTH_DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def is_valid_email(email: str) -> bool:
    pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
    return bool(re.match(pattern, email))


def hash_password(password: str, salt: str = None) -> str:
    if salt is None:
        salt = secrets.token_hex(16)

    pwd_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        100_000,
    )
    return f"{salt}${pwd_hash.hex()}"


def verify_password(password: str, stored_password: str) -> bool:
    try:
        salt, stored_hash = stored_password.split("$", 1)
        test_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            100_000,
        ).hex()
        return hmac.compare_digest(test_hash, stored_hash)
    except Exception:
        return False


def generate_otp() -> str:
    return f"{secrets.randbelow(900000) + 100000}"


def create_access_token(data: dict) -> str:
    token = secrets.token_urlsafe(32)
    ACTIVE_TOKENS[token] = {
        "sub": data.get("sub"),
        "role": data.get("role", "admin"),
        "email": data.get("email"),
        "created_at": datetime.utcnow().isoformat(),
    }
    return token


def get_current_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    user = ACTIVE_TOKENS.get(token)

    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token.")

    return user


def send_email_via_brevo_api(to_email: str, subject: str, otp: str, purpose: str):
    brevo_api_key = os.getenv("BREVO_API_KEY")
    mail_from = os.getenv("MAIL_FROM")
    sender_name = os.getenv("MAIL_SENDER_NAME", "RefundGuard")

    if not brevo_api_key or not mail_from:
        raise HTTPException(
            status_code=500,
            detail="BREVO_API_KEY or MAIL_FROM is not configured.",
        )

    html_body = f"""
    <html>
      <body>
        <h2>RefundGuard Verification</h2>
        <p>You requested <b>{purpose}</b>.</p>
        <p>Your OTP is:</p>
        <h1 style="letter-spacing: 4px;">{otp}</h1>
        <p>This OTP expires in {OTP_EXPIRY_MINUTES} minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
      </body>
    </html>
    """

    payload = {
        "sender": {
            "name": sender_name,
            "email": mail_from
        },
        "to": [
            {
                "email": to_email
            }
        ],
        "subject": subject,
        "htmlContent": html_body,
    }

    headers = {
        "accept": "application/json",
        "api-key": brevo_api_key,
        "content-type": "application/json",
    }

    print("Using Brevo API to send email")
    print("MAIL_FROM:", mail_from)
    print("Sending OTP email to:", to_email)

    try:
        response = requests.post(
            "https://api.brevo.com/v3/smtp/email",
            json=payload,
            headers=headers,
            timeout=30,
        )

        if response.status_code >= 400:
            print("BREVO ERROR:", response.status_code, response.text)
            raise HTTPException(
                status_code=500,
                detail=f"Brevo email failed: {response.text}",
            )

        print("Email sent successfully via Brevo API.")

    except HTTPException:
        raise
    except Exception as e:
        print("BREVO API ERROR:", str(e))
        raise HTTPException(
            status_code=500,
            detail=f"Email sending failed: {str(e)}",
        )


def send_email_via_smtp(to_email: str, subject: str, otp: str, purpose: str):
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASS")
    mail_from = os.getenv("MAIL_FROM", smtp_user)

    print("Using SMTP to send email")
    print("SMTP_HOST:", smtp_host)
    print("SMTP_PORT:", smtp_port)
    print("SMTP_USER:", smtp_user)
    print("MAIL_FROM:", mail_from)
    print("SMTP_PASS exists:", bool(smtp_pass))
    print("Sending OTP email to:", to_email)

    if not smtp_user or not smtp_pass:
        raise HTTPException(
            status_code=500,
            detail="SMTP is not configured. Set SMTP_USER and SMTP_PASS.",
        )

    html_body = f"""
    <html>
      <body>
        <h2>RefundGuard Verification</h2>
        <p>You requested <b>{purpose}</b>.</p>
        <p>Your OTP is:</p>
        <h1 style="letter-spacing: 4px;">{otp}</h1>
        <p>This OTP expires in {OTP_EXPIRY_MINUTES} minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
      </body>
    </html>
    """

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = mail_from
    msg["To"] = to_email
    msg.attach(MIMEText(html_body, "html"))

    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=30) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.sendmail(mail_from, to_email, msg.as_string())
            print("Email sent successfully via SMTP.")
    except Exception as e:
        print("SMTP EMAIL ERROR:", str(e))
        raise HTTPException(
            status_code=500,
            detail=f"Email sending failed: {str(e)}"
        )


def send_email_otp(to_email: str, subject: str, otp: str, purpose: str):
    brevo_api_key = os.getenv("BREVO_API_KEY")

    # Production-safe path: if Brevo API key exists, use API
    if brevo_api_key:
        send_email_via_brevo_api(to_email, subject, otp, purpose)
        return

    # Local fallback: use SMTP
    send_email_via_smtp(to_email, subject, otp, purpose)


def init_auth_db():
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS otp_codes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            otp TEXT NOT NULL,
            purpose TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            attempts INTEGER NOT NULL DEFAULT 0,
            is_used INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        )
    """)

    default_username = os.getenv("ADMIN_USERNAME", "admin")
    default_email = os.getenv("ADMIN_EMAIL", "admin@gmail.com").strip().lower()
    default_password = os.getenv("ADMIN_PASSWORD", "admin123")

    cur.execute(
        "SELECT id, username, email FROM admin_users WHERE email = ? OR username = ?",
        (default_email, default_username),
    )
    existing = cur.fetchone()

    if not existing:
        cur.execute(
            """
            INSERT INTO admin_users (username, email, password_hash, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (
                default_username,
                default_email,
                hash_password(default_password),
                datetime.utcnow().isoformat(),
            ),
        )
    else:
        cur.execute(
            """
            UPDATE admin_users
            SET email = ?, password_hash = ?
            WHERE username = ?
            """,
            (
                default_email,
                hash_password(default_password),
                default_username,
            ),
        )

    conn.commit()
    conn.close()


def get_admin_by_email(email: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM admin_users WHERE email = ?", (email,))
    row = cur.fetchone()
    conn.close()
    return row


def authenticate_admin(email: str, password: str) -> bool:
    admin = get_admin_by_email(email.strip().lower())
    if not admin:
        return False
    return verify_password(password, admin["password_hash"])


def save_otp(email: str, otp: str, purpose: str):
    expires_at = (datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES)).isoformat()

    conn = get_connection()
    cur = conn.cursor()

    cur.execute(
        """
        UPDATE otp_codes
        SET is_used = 1
        WHERE email = ? AND purpose = ? AND is_used = 0
        """,
        (email, purpose),
    )

    cur.execute(
        """
        INSERT INTO otp_codes (email, otp, purpose, expires_at, attempts, is_used, created_at)
        VALUES (?, ?, ?, ?, 0, 0, ?)
        """,
        (
            email,
            otp,
            purpose,
            expires_at,
            datetime.utcnow().isoformat(),
        ),
    )

    conn.commit()
    conn.close()


def get_latest_active_otp(email: str, purpose: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT * FROM otp_codes
        WHERE email = ? AND purpose = ? AND is_used = 0
        ORDER BY id DESC
        LIMIT 1
        """,
        (email, purpose),
    )
    row = cur.fetchone()
    conn.close()
    return row


def mark_otp_used(otp_id: int):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("UPDATE otp_codes SET is_used = 1 WHERE id = ?", (otp_id,))
    conn.commit()
    conn.close()


def increment_otp_attempt(otp_id: int):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?",
        (otp_id,),
    )
    conn.commit()
    conn.close()


def update_admin_password(email: str, new_password: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "UPDATE admin_users SET password_hash = ? WHERE email = ?",
        (hash_password(new_password), email),
    )
    conn.commit()
    conn.close()


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest):
    email = payload.email.strip().lower()
    password = payload.password.strip()

    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Enter a valid email address.")

    admin = get_admin_by_email(email)
    if not admin:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if not verify_password(password, admin["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token({
        "sub": admin["username"],
        "role": "admin",
        "email": admin["email"],
    })

    return AuthResponse(
        success=True,
        message="Login successful.",
        access_token=token,
        token_type="bearer",
        username=admin["username"],
        email=admin["email"],
    )


@router.post("/request-login-otp", response_model=AuthResponse)
def request_login_otp(payload: RequestOtpRequest):
    email = payload.email.strip().lower()

    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Enter a valid email address.")

    admin = get_admin_by_email(email)

    if admin:
        otp = generate_otp()
        save_otp(email, otp, "login")
        send_email_otp(
            to_email=email,
            subject="RefundGuard Login OTP",
            otp=otp,
            purpose="admin login",
        )

    return AuthResponse(
        success=True,
        message="If this email is registered, an OTP has been sent."
    )


@router.post("/verify-login-otp", response_model=AuthResponse)
def verify_login_otp(payload: VerifyOtpLoginRequest):
    email = payload.email.strip().lower()
    otp = payload.otp.strip()

    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Enter a valid email address.")

    admin = get_admin_by_email(email)
    if not admin:
        raise HTTPException(status_code=401, detail="Invalid OTP or email.")

    record = get_latest_active_otp(email, "login")
    if not record:
        raise HTTPException(status_code=400, detail="No active OTP found. Request a new OTP.")

    if record["attempts"] >= OTP_MAX_ATTEMPTS:
        mark_otp_used(record["id"])
        raise HTTPException(status_code=400, detail="Too many wrong attempts. Request a new OTP.")

    if datetime.utcnow() > datetime.fromisoformat(record["expires_at"]):
        mark_otp_used(record["id"])
        raise HTTPException(status_code=400, detail="OTP has expired. Request a new OTP.")

    if otp != record["otp"]:
        increment_otp_attempt(record["id"])
        raise HTTPException(status_code=400, detail="Invalid OTP.")

    mark_otp_used(record["id"])

    token = create_access_token({
        "sub": admin["username"],
        "role": "admin",
        "email": admin["email"],
    })

    return AuthResponse(
        success=True,
        message="OTP verified. Login successful.",
        access_token=token,
        token_type="bearer",
        username=admin["username"],
        email=admin["email"],
    )


@router.post("/forgot-password", response_model=AuthResponse)
def forgot_password(payload: RequestOtpRequest):
    email = payload.email.strip().lower()

    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Enter a valid email address.")

    admin = get_admin_by_email(email)

    if admin:
        otp = generate_otp()
        save_otp(email, otp, "reset_password")
        send_email_otp(
            to_email=email,
            subject="RefundGuard Password Reset OTP",
            otp=otp,
            purpose="password reset",
        )

    return AuthResponse(
        success=True,
        message="If this email is registered, a password reset OTP has been sent."
    )


@router.post("/reset-password", response_model=AuthResponse)
def reset_password(payload: ResetPasswordRequest):
    email = payload.email.strip().lower()
    otp = payload.otp.strip()
    new_password = payload.new_password.strip()

    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Enter a valid email address.")

    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")

    admin = get_admin_by_email(email)
    if not admin:
        raise HTTPException(status_code=400, detail="Invalid request.")

    record = get_latest_active_otp(email, "reset_password")
    if not record:
        raise HTTPException(status_code=400, detail="No active OTP found. Request a new OTP.")

    if record["attempts"] >= OTP_MAX_ATTEMPTS:
        mark_otp_used(record["id"])
        raise HTTPException(status_code=400, detail="Too many wrong attempts. Request a new OTP.")

    if datetime.utcnow() > datetime.fromisoformat(record["expires_at"]):
        mark_otp_used(record["id"])
        raise HTTPException(status_code=400, detail="OTP has expired. Request a new OTP.")

    if otp != record["otp"]:
        increment_otp_attempt(record["id"])
        raise HTTPException(status_code=400, detail="Invalid OTP.")

    update_admin_password(email, new_password)
    mark_otp_used(record["id"])

    return AuthResponse(
        success=True,
        message="Password has been reset successfully."
    )