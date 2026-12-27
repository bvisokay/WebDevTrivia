from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from ..db import get_db
from ..deps import require_admin
from ..models import Category, Question
from ..schemas import (
    QUIZ_MAX_AMOUNT,
    ImportIn,
    ImportOut,
    QuestionIn,
    QuestionOut,
    QuizQuestionOut,
)

router = APIRouter(tags=["questions"])


def _out(q: Question) -> QuestionOut:
    return QuestionOut(
        id=q.id,
        category_id=q.category_id,
        category=q.category.name,
        question=q.question,
        correct_answer=q.correct_answer,
        incorrect_answers=q.incorrect_answers,
        difficulty=q.difficulty,
        created_at=q.created_at,
    )


def _require_category(db: Session, category_id: int) -> Category:
    cat = db.get(Category, category_id)
    if cat is None:
        raise HTTPException(422, "Category does not exist")
    return cat


def _apply(q: Question, body: QuestionIn) -> None:
    q.category_id = body.category_id
    q.question = body.question
    q.correct_answer = body.correct_answer
    q.incorrect_answer_1, q.incorrect_answer_2, q.incorrect_answer_3 = body.incorrect_answers
    q.difficulty = body.difficulty


# ---------- public: play ----------


@router.get("/api/quiz", response_model=list[QuizQuestionOut])
def quiz(
    amount: int = Query(5, ge=1, le=QUIZ_MAX_AMOUNT),
    category_id: int | None = Query(None),
    db: Session = Depends(get_db),
) -> list[QuizQuestionOut]:
    stmt = select(Question).options(joinedload(Question.category)).order_by(func.random()).limit(amount)
    if category_id is not None:
        stmt = stmt.where(Question.category_id == category_id)
    return [
        QuizQuestionOut(
            id=q.id,
            category=q.category.name,
            question=q.question,
            correct_answer=q.correct_answer,
            incorrect_answers=q.incorrect_answers,
        )
        for q in db.scalars(stmt)
    ]


# ---------- admin: manage ----------

admin = APIRouter(prefix="/api/questions", tags=["questions"], dependencies=[Depends(require_admin)])


@admin.get("", response_model=list[QuestionOut])
def list_questions(category_id: int | None = None, db: Session = Depends(get_db)) -> list[QuestionOut]:
    stmt = (
        select(Question).options(joinedload(Question.category)).order_by(Question.created_at.desc(), Question.id.desc())
    )
    if category_id is not None:
        stmt = stmt.where(Question.category_id == category_id)
    return [_out(q) for q in db.scalars(stmt)]


@admin.post("", response_model=QuestionOut, status_code=status.HTTP_201_CREATED)
def create_question(body: QuestionIn, db: Session = Depends(get_db)) -> QuestionOut:
    _require_category(db, body.category_id)
    q = Question()
    _apply(q, body)
    db.add(q)
    db.commit()
    db.refresh(q)
    return _out(q)


@admin.patch("/{question_id}", response_model=QuestionOut)
def update_question(question_id: int, body: QuestionIn, db: Session = Depends(get_db)) -> QuestionOut:
    q = db.get(Question, question_id)
    if q is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Question not found")
    _require_category(db, body.category_id)
    _apply(q, body)
    db.commit()
    db.refresh(q)
    return _out(q)


@admin.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(question_id: int, db: Session = Depends(get_db)) -> None:
    q = db.get(Question, question_id)
    if q is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Question not found")
    db.delete(q)
    db.commit()


@admin.post("/import", response_model=ImportOut)
def import_questions(body: ImportIn, db: Session = Depends(get_db)) -> ImportOut:
    """Bulk import in the CSV row format. All-or-nothing; missing categories are created, existing questions skipped."""
    return import_rows(db, body)


def import_rows(db: Session, body: ImportIn) -> ImportOut:
    """Add rows whose (category, question text) is not in the database yet, so a CSV can be re-imported safely."""
    seen = {(name, text) for name, text in db.execute(select(Category.name, Question.question).join(Question.category))}
    imported = 0
    existing = {c.name: c for c in db.scalars(select(Category))}
    created: list[str] = []
    for row in body.rows:
        key = (row.category, row.question)
        if key in seen:
            continue
        seen.add(key)
        imported += 1
        cat = existing.get(row.category)
        if cat is None:
            cat = Category(name=row.category)
            db.add(cat)
            existing[row.category] = cat
            created.append(row.category)
        db.add(
            Question(
                category=cat,
                question=row.question,
                correct_answer=row.correct_answer,
                incorrect_answer_1=row.incorrect_answer_1,
                incorrect_answer_2=row.incorrect_answer_2,
                incorrect_answer_3=row.incorrect_answer_3,
            )
        )
    db.commit()
    return ImportOut(imported=imported, skipped=len(body.rows) - imported, categories_created=created)
