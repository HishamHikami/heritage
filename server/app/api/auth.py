from fastapi import APIRouter, HTTPException, status
from sqlalchemy import or_, select

from app.api.deps import CurrentUser, DbSession
from app.core.security import create_access_token, hash_password, verify_password
from app.models import User
from app.schemas import LoginIn, RegisterIn, TokenOut, UserOut, normalize_phone

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(body: RegisterIn, db: DbSession) -> TokenOut:
    conds = []
    if body.email:
        conds.append(User.email == body.email)
    if body.phone:
        conds.append(User.phone == body.phone)
    if db.scalar(select(User.id).where(or_(*conds))):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email or phone already exists")
    user = User(email=body.email, phone=body.phone, display_name=body.display_name,
                password_hash=hash_password(body.password))
    db.add(user)
    db.commit()
    return TokenOut(access_token=create_access_token(user.id))


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: DbSession) -> TokenOut:
    ident = body.identifier.strip()
    if "@" in ident:
        user = db.scalar(select(User).where(User.email == ident.lower()))
    else:
        try:
            user = db.scalar(select(User).where(User.phone == normalize_phone(ident)))
        except ValueError:
            user = None
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email/phone or password")
    return TokenOut(access_token=create_access_token(user.id))


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> User:
    return user
