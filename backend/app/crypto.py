import base64
import hashlib
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from app.config import settings


def _get_aes_key() -> bytes:
    raw = settings.ENCRYPTION_KEY.strip()
    if raw:
        try:
            decoded = base64.urlsafe_b64decode(raw.encode("utf-8"))
            if len(decoded) == 32:
                return decoded
        except Exception:
            pass
    return hashlib.sha256(settings.JWT_SECRET.encode("utf-8")).digest()


def _build_aad(user_id: int | None) -> bytes | None:
    return f"user:{user_id}".encode("utf-8") if user_id is not None else None


def encrypt_api_key(plaintext: str, user_id: int | None = None) -> str:
    aesgcm = AESGCM(_get_aes_key())
    nonce = os.urandom(12)
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode("utf-8"), _build_aad(user_id))
    return base64.urlsafe_b64encode(nonce + ciphertext).decode("utf-8")


def decrypt_api_key(token: str, user_id: int | None = None) -> str:
    aesgcm = AESGCM(_get_aes_key())
    raw = base64.urlsafe_b64decode(token.encode("utf-8"))
    nonce, ciphertext = raw[:12], raw[12:]
    return aesgcm.decrypt(nonce, ciphertext, _build_aad(user_id)).decode("utf-8")


def mask_api_key(plaintext: str) -> str:
    if len(plaintext) <= 8:
        return "****"
    return f"{plaintext[:4]}****{plaintext[-4:]}"