import os
import socket
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.deps import get_db

router = APIRouter(prefix="/api/v1", tags=["health"])


def _get_lab_ip() -> str:
    env_ip = os.getenv("LAB_IP")
    if env_ip:
        return env_ip
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.168.9.1", 80))
            return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db_reachable = False
    try:
        db.execute(text("SELECT 1"))
        db_reachable = True
    except Exception:
        db_reachable = False

    return {
        "status": "ok",
        "hostname": socket.gethostname(),
        "ip": _get_lab_ip(),
        "database_reachable": db_reachable,
    }