from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import SupportMessage, User
from ..schemas import SupportIn

router = APIRouter(prefix="/api/support", tags=["support"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_support_message(
    body: SupportIn,
    user: User | None = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    db.add(
        SupportMessage(
            name=body.name,
            email=str(body.email),
            message=body.message,
            from_logged_in_user=user is not None,
        )
    )
    db.commit()
    return {"status": "received"}
