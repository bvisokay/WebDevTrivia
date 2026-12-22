from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import require_admin
from ..models import Category, Question
from ..schemas import CategoryIn, CategoryOut

router = APIRouter(prefix="/api/categories", tags=["categories"])


def _counts(db: Session) -> list[CategoryOut]:
    rows = db.execute(
        select(Category.id, Category.name, func.count(Question.id))
        .outerjoin(Question, Question.category_id == Category.id)
        .group_by(Category.id)
        .order_by(Category.name)
    ).all()
    return [CategoryOut(id=i, name=n, question_count=c) for i, n, c in rows]


def _get_or_404(db: Session, category_id: int) -> Category:
    cat = db.get(Category, category_id)
    if cat is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Category not found")
    return cat


def _out(db: Session, cat: Category) -> CategoryOut:
    count = db.scalar(select(func.count(Question.id)).where(Question.category_id == cat.id)) or 0
    return CategoryOut(id=cat.id, name=cat.name, question_count=count)


@router.get("", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)) -> list[CategoryOut]:
    return _counts(db)


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
def create_category(body: CategoryIn, db: Session = Depends(get_db)) -> CategoryOut:
    cat = Category(name=body.name)
    db.add(cat)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, f"Category '{body.name}' already exists") from None
    return CategoryOut(id=cat.id, name=cat.name, question_count=0)


@router.patch("/{category_id}", response_model=CategoryOut, dependencies=[Depends(require_admin)])
def rename_category(category_id: int, body: CategoryIn, db: Session = Depends(get_db)) -> CategoryOut:
    cat = _get_or_404(db, category_id)
    cat.name = body.name
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, f"Category '{body.name}' already exists") from None
    return _out(db, cat)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def delete_category(category_id: int, db: Session = Depends(get_db)) -> None:
    """Deletes the category and (via ON DELETE CASCADE) every question in it."""
    db.delete(_get_or_404(db, category_id))
    db.commit()
