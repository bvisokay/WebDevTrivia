from __future__ import annotations

import pytest


def _q(category_id, **over):
    body = {
        "category_id": category_id,
        "question": "What does CSS stand for?",
        "correct_answer": "Cascading Style Sheets",
        "incorrect_answers": ["Computer Style Sheets", "Creative Style System", "Colorful Style Sheets"],
    }
    body.update(over)
    return body


# ---------- quiz (public) ----------


def test_quiz_default_amount_and_shape(client, sample):
    r = client.get("/api/quiz")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 4  # fewer than the default 5 exist
    assert set(data[0]) == {"id", "category", "question", "correct_answer", "incorrect_answers"}
    assert len({q["id"] for q in data}) == len(data)


def test_quiz_amount_limits(client, sample):
    assert len(client.get("/api/quiz", params={"amount": 2}).json()) == 2
    for bad in ("0", "51", "abc", "-1"):
        assert client.get("/api/quiz", params={"amount": bad}).status_code == 422


def test_quiz_category_filter(client, sample):
    data = client.get("/api/quiz", params={"category_id": sample["css"], "amount": 10}).json()
    assert [q["category"] for q in data] == ["css"]
    assert client.get("/api/quiz", params={"category_id": 999}).json() == []


# ---------- admin CRUD ----------


def test_admin_routes_require_login(client, sample):
    assert client.get("/api/questions").status_code == 401
    assert client.post("/api/questions", json=_q(sample["css"])).status_code == 401
    assert client.patch("/api/questions/1", json=_q(sample["css"])).status_code == 401
    assert client.delete("/api/questions/1").status_code == 401
    assert client.post("/api/questions/import", json={"rows": []}).status_code == 401


def test_list_all_newest_first(admin_client, sample):
    data = admin_client.get("/api/questions").json()
    assert len(data) == 4
    assert data[0]["question"] == "css q"
    assert data[0]["category"] == "css"
    assert data[0]["incorrect_answers"] == ["a", "b", "c"]


def test_create_trims_and_returns(admin_client, sample):
    r = admin_client.post("/api/questions", json=_q(sample["css"], question="  padded?  "))
    assert r.status_code == 201
    body = r.json()
    assert body["question"] == "padded?"
    assert body["category"] == "css"
    assert body["difficulty"] == "easy"


@pytest.mark.parametrize(
    "override",
    [
        {"question": "   "},
        {"correct_answer": ""},
        {"question": "x" * 251},
        {"correct_answer": "x" * 101},
        {"incorrect_answers": ["a", "b"]},
        {"incorrect_answers": ["a", "b", ""]},
        {"incorrect_answers": ["Cascading Style Sheets", "b", "c"]},
        {"incorrect_answers": ["cascading style sheets", "b", "c"]},
        {"incorrect_answers": ["a", "a", "c"]},
        {"difficulty": "impossible"},
    ],
)
def test_create_validation(admin_client, sample, override):
    assert admin_client.post("/api/questions", json=_q(sample["css"], **override)).status_code == 422


def test_create_unknown_category(admin_client, sample):
    assert admin_client.post("/api/questions", json=_q(999)).status_code == 422


def test_update_and_delete(admin_client, sample):
    qid = admin_client.post("/api/questions", json=_q(sample["css"])).json()["id"]
    r = admin_client.patch(f"/api/questions/{qid}", json=_q(sample["html"], question="Moved?"))
    assert r.status_code == 200
    assert r.json()["category"] == "html"
    assert r.json()["question"] == "Moved?"
    assert admin_client.patch(f"/api/questions/{qid}", json=_q(sample["html"], correct_answer="")).status_code == 422
    assert admin_client.delete(f"/api/questions/{qid}").status_code == 204
    assert admin_client.delete(f"/api/questions/{qid}").status_code == 404
    assert admin_client.patch(f"/api/questions/{qid}", json=_q(sample["html"])).status_code == 404


# ---------- import ----------


def _row(**over):
    row = {
        "category": "css",
        "question": "Imported?",
        "correct_answer": "yes",
        "incorrect_answer_1": "no",
        "incorrect_answer_2": "maybe",
        "incorrect_answer_3": "never",
    }
    row.update(over)
    return row


def test_import_creates_missing_categories(admin_client, sample):
    rows = [_row(), _row(category="New Thing", question="q1"), _row(category="new thing", question="q2")]
    r = admin_client.post("/api/questions/import", json={"rows": rows})
    assert r.status_code == 200, r.text
    assert r.json() == {"imported": 3, "skipped": 0, "categories_created": ["new-thing"]}
    counts = {c["name"]: c["question_count"] for c in admin_client.get("/api/categories").json()}
    assert counts == {"css": 2, "html": 3, "new-thing": 2}


def test_import_skips_existing_and_repeated_questions(admin_client, sample):
    rows = [_row(), _row(), _row(category="html")]
    r = admin_client.post("/api/questions/import", json={"rows": rows})
    assert r.json() == {"imported": 2, "skipped": 1, "categories_created": []}
    r = admin_client.post("/api/questions/import", json={"rows": [*rows, _row(question="Another?")]})
    assert r.json() == {"imported": 1, "skipped": 3, "categories_created": []}
    assert len(admin_client.get("/api/questions").json()) == 7


def test_import_is_all_or_nothing(admin_client, sample):
    rows = [_row(category="brand-new"), _row(correct_answer="no")]
    r = admin_client.post("/api/questions/import", json={"rows": rows})
    assert r.status_code == 422
    # error points at the bad row
    assert any(err["loc"][:3] == ["body", "rows", 1] for err in r.json()["detail"])
    assert len(admin_client.get("/api/questions").json()) == 4
    assert "brand-new" not in [c["name"] for c in admin_client.get("/api/categories").json()]


def test_import_limits(admin_client):
    assert admin_client.post("/api/questions/import", json={"rows": []}).status_code == 422
    rows = [_row(question=f"q{i}") for i in range(101)]
    assert admin_client.post("/api/questions/import", json={"rows": rows}).status_code == 422
