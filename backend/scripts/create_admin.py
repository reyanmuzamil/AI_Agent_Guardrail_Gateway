import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1]))

from app.database import Base, SessionLocal, engine
from app.models import User
from app.security import hash_password


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    username = input("Admin username [admin]: ").strip() or "admin"
    email = input("Admin email [admin@gateway.local]: ").strip() or "admin@gateway.local"
    password = input("Admin password [AdminPass123!]: ").strip() or "AdminPass123!"

    existing = db.query(User).filter(User.username == username).first()
    if existing:
        existing.role = "admin"
        existing.password_hash = hash_password(password)
        print(f"Updated existing user '{username}' to role='admin'.")
    else:
        admin_user = User(
            username=username,
            email=email,
            password_hash=hash_password(password),
            role="admin",
        )
        db.add(admin_user)
        print(f"Created new admin user '{username}'.")
    db.commit()
    db.close()


if __name__ == "__main__":
    main()