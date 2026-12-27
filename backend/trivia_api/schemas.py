"""Request/response models and the shared validation rules."""

from __future__ import annotations

import re
import unicodedata
from datetime import datetime
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    EmailStr,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

from .security import MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH

CATEGORY_MIN = 3
CATEGORY_MAX = 40
QUESTION_MAX = 250
ANSWER_MAX = 100
IMPORT_MAX_ROWS = 100
QUIZ_MAX_AMOUNT = 50

Difficulty = Literal["easy", "medium", "hard"]
Answer = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=ANSWER_MAX)]
QuestionText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=QUESTION_MAX)]


def normalize_category_name(raw: str) -> str:
    """Lowercase, trim, collapse whitespace into dashes (category names appear in URLs/filters)."""
    return re.sub(r"\s+", "-", raw.strip().lower())


# ---------- auth ----------


class LoginIn(BaseModel):
    email: EmailStr
    password: Annotated[str, StringConstraints(min_length=1, max_length=MAX_PASSWORD_LENGTH)]


class PasswordChangeIn(BaseModel):
    old_password: Annotated[str, StringConstraints(min_length=1, max_length=MAX_PASSWORD_LENGTH)]
    new_password: Annotated[str, StringConstraints(min_length=MIN_PASSWORD_LENGTH, max_length=MAX_PASSWORD_LENGTH)]


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    role: str


# ---------- categories ----------


class CategoryIn(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def _normalize(cls, v: str) -> str:
        v = normalize_category_name(v)
        if v in {"{}", "[]"}:
            raise ValueError("Invalid category name")
        if not CATEGORY_MIN <= len(v) <= CATEGORY_MAX:
            raise ValueError(f"Category name must be {CATEGORY_MIN}-{CATEGORY_MAX} characters")
        return v


class CategoryOut(BaseModel):
    id: int
    name: str
    question_count: int


# ---------- questions ----------


def _check_answers(correct: str, incorrect: list[str]) -> None:
    lowered = [a.casefold() for a in incorrect]
    if correct.casefold() in lowered:
        raise ValueError("Correct answer cannot match an incorrect answer")
    if len(set(lowered)) != len(lowered):
        raise ValueError("Incorrect answers must all be different")


class QuestionIn(BaseModel):
    category_id: int
    question: QuestionText
    correct_answer: Answer
    incorrect_answers: Annotated[list[Answer], Field(min_length=3, max_length=3)]
    difficulty: Difficulty = "easy"

    @model_validator(mode="after")
    def _answers(self) -> QuestionIn:
        _check_answers(self.correct_answer, self.incorrect_answers)
        return self


class QuestionOut(BaseModel):
    id: int
    category_id: int
    category: str
    question: str
    correct_answer: str
    incorrect_answers: list[str]
    difficulty: str
    created_at: datetime


class QuizQuestionOut(BaseModel):
    id: int
    category: str
    question: str
    correct_answer: str
    incorrect_answers: list[str]


class ImportRow(BaseModel):
    """One row in the CSV import/export format."""

    category: str
    question: QuestionText
    correct_answer: Answer
    incorrect_answer_1: Answer
    incorrect_answer_2: Answer
    incorrect_answer_3: Answer

    @field_validator("category")
    @classmethod
    def _cat(cls, v: str) -> str:
        return CategoryIn(name=v).name

    @model_validator(mode="after")
    def _answers(self) -> ImportRow:
        _check_answers(self.correct_answer, [self.incorrect_answer_1, self.incorrect_answer_2, self.incorrect_answer_3])
        return self


class ImportIn(BaseModel):
    rows: Annotated[list[ImportRow], Field(min_length=1, max_length=IMPORT_MAX_ROWS)]


class ImportOut(BaseModel):
    imported: int
    skipped: int = 0
    categories_created: list[str]


# ---------- support ----------


# Characters that reorder the text around them, so what is displayed differs from what was sent.
_BIDI_CONTROLS = set("\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069")


def clean_text(raw: object) -> object:
    """Trim, and drop invisible control characters, keeping tabs and line breaks (as \\n).

    HTML is left alone on purpose: people report questions about HTML, and whatever displays the text must
    escape it anyway. Non-strings pass through for pydantic to reject.
    """
    if not isinstance(raw, str):
        return raw
    text = re.sub(r"\r\n?|[\u2028\u2029]", "\n", raw)
    text = re.sub(r"[\ud800-\udfff]", "\ufffd", text)  # unpaired surrogates cannot be encoded as UTF-8
    text = "".join(c for c in text if c in "\n\t" or (unicodedata.category(c) != "Cc" and c not in _BIDI_CONTROLS))
    return text.strip()


def clean_line(raw: object) -> object:
    """Like clean_text, but on a single line (a name must not be able to start a new email header)."""
    text = clean_text(raw)
    return " ".join(text.split()) if isinstance(text, str) else text


def clean_email(raw: object) -> object:
    """Make an address with any such character invalid. Dropping it would leave a different address."""
    if isinstance(raw, str) and clean_text(raw) != raw.strip():
        return ""
    return raw


class SupportIn(BaseModel):
    name: Annotated[str, BeforeValidator(clean_line), StringConstraints(min_length=2, max_length=50)]
    email: Annotated[EmailStr, BeforeValidator(clean_email), Field(max_length=100)]
    message: Annotated[str, BeforeValidator(clean_text), StringConstraints(min_length=1, max_length=1000)]
    # Honeypot: hidden in the form, so only bots fill it in.
    fax: Annotated[str, BeforeValidator(clean_line)] = ""
