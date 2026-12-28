import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import (
    SignupResponse,
    TokenResponse,
    UserLoginRequest,
    UserPublicResponse,
    UserSignupRequest,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["Authentication"])

INVALID_CREDENTIALS_MSG = "Invalid email or password."


@router.post(
    "/signup",
    response_model=SignupResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
    responses={
        409: {"description": "Email address is already registered"},
        503: {"description": "Database service unavailable"},
    },
)
def signup(
    payload: UserSignupRequest,
    db: Session = Depends(get_db),
) -> SignupResponse:
    """Register a user with bcrypt-hashed password and default 'user' role."""
    try:
        existing = db.scalar(select(User).where(User.email == payload.email))
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email address already exists.",
            )

        user = User(
            full_name=payload.full_name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            role="user",  # Never trust client-supplied role values
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return SignupResponse(
            message="Account created successfully. You can now sign in.",
            user=UserPublicResponse.model_validate(user),
        )
    except HTTPException:
        raise
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Signup failed due to DB error: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to register account at this time.",
        )


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Authenticate user and issue JWT access token",
    responses={
        401: {"description": "Invalid email or password"},
        503: {"description": "Database service unavailable"},
    },
)
def login(
    payload: UserLoginRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Verify credentials with bcrypt and return a signed JWT access token."""
    try:
        user = db.scalar(select(User).where(User.email == payload.email))
    except SQLAlchemyError as exc:
        logger.error("Login lookup failed: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is temporarily unavailable.",
        )

    # Always return a generic error message to avoid user enumeration
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=INVALID_CREDENTIALS_MSG,
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token, expires_in = create_access_token(user.id, user.role)
    return TokenResponse(
        access_token=access_token,
        expires_in=expires_in,
        user=UserPublicResponse.model_validate(user),
    )


@router.get(
    "/me",
    response_model=UserPublicResponse,
    summary="Get the currently authenticated user",
    responses={401: {"description": "Missing, invalid, or expired token"}},
)
def get_me(current_user: User = Depends(get_current_user)) -> User:
    """Return details for the authenticated user derived from the JWT token."""
    return current_user


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    summary="Log out the currently authenticated user",
    responses={401: {"description": "Missing, invalid, or expired token"}},
)
def logout(_current_user: User = Depends(get_current_user)) -> dict[str, str]:
    """Acknowledge logout for stateless JWT clients (client clears stored token)."""
    return {
        "message": "Logged out successfully. Please clear your access token on the client."
    }
