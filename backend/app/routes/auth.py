import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta

import jwt
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.user import User

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _secret():
    return os.getenv("SECRET_KEY", "dev-secret")


def hash_pw(pw: str, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(8)
    return f"{salt}${hashlib.pbkdf2_hmac('sha256', pw.encode(), salt.encode(), 100_000).hex()}"


def verify_pw(pw: str, stored: str) -> bool:
    return hmac.compare_digest(hash_pw(pw, stored.split("$")[0]), stored)


def make_token(u: User) -> str:
    return jwt.encode({"sub": str(u.id), "exp": datetime.utcnow() + timedelta(days=7)}, _secret(), algorithm="HS256")


def current_user(authorization: str | None = Header(None), db: Session = Depends(get_db)):
    """Demo mode (REQUIRE_AUTH=0) lets anonymous calls through; set REQUIRE_AUTH=1 to enforce JWT."""
    if authorization and authorization.startswith("Bearer "):
        try:
            data = jwt.decode(authorization[7:], _secret(), algorithms=["HS256"])
        except jwt.PyJWTError:
            raise HTTPException(401, "Invalid or expired token")
        user = db.get(User, int(data["sub"]))
        if user:
            return user
    if os.getenv("REQUIRE_AUTH", "0") == "1":
        raise HTTPException(401, "Login required")
    return None


class Credentials(BaseModel):
    email: str
    password: str
    name: str = ""


@router.post("/register")
def register(body: Credentials, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == body.email.lower()).first():
        raise HTTPException(409, "Email already registered")
    u = User(email=body.email.lower(), name=body.name, password_hash=hash_pw(body.password))
    db.add(u)
    db.commit()
    return {"token": make_token(u), "user": {"id": u.id, "email": u.email, "name": u.name}}


@router.post("/login")
def login(body: Credentials, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.email == body.email.lower()).first()
    if not u or not verify_pw(body.password, u.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"token": make_token(u), "user": {"id": u.id, "email": u.email, "name": u.name}}


@router.get("/me")
def me(user=Depends(current_user)):
    return {"id": user.id, "email": user.email, "name": user.name} if user else {"demo": True}
