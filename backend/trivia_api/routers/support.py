from __future__ import annotations

from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import SupportMessage, User, utcnow
from ..schemas import SupportIn

router = APIRouter(prefix="/api/support", tags=["support"])

# Total across all visitors. Nginx limits each address; this caps what a distributed flood can store and email.
MAX_PER_DAY = 100


@router.post("", status_code=status.HTTP_201_CREATED)
def create_support_message(
    body: SupportIn,
    user: User | None = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    recent = select(func.count(SupportMessage.id)).where(SupportMessage.created_at > utcnow() - timedelta(days=1))
    if db.scalar(recent) >= MAX_PER_DAY:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS, "We have received too many messages. Please try again tomorrow."
        )
    db.add(
        SupportMessage(
            name=body.name,
            email=str(body.email),
            message=body.message,
            status="spam" if body.fax else "pending",
            from_logged_in_user=user is not None,
        )
    )
    db.commit()
    # Same answer for spam, so a bot cannot tell it was caught.
    return {"status": "received"}
