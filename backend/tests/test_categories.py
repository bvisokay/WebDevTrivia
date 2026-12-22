from __future__ import annotations


def test_list_is_public_with_counts(client, sample):
    r = client.get("/api/categories")
    assert r.status_code == 200
    assert r.json() == [
        {"id": sample["css"], "name": "css", "question_count": 1},
        {"id": sample["html"], "name": "html", "question_count": 3},
    ]


def test_writes_require_admin(client, sample):
    assert client.post("/api/categories", json={"name": "react"}).status_code == 401
    assert client.patch(f"/api/categories/{sample['css']}", json={"name": "scss"}).status_code == 401
    assert client.delete(f"/api/categories/{sample['css']}").status_code == 401


def test_create_normalizes_name(admin_client):
    r = admin_client.post("/api/categories", json={"name": "  Web   Accessibility "})
    assert r.status_code == 201
    assert r.json()["name"] == "web-accessibility"


def test_create_validation(admin_client):
    assert admin_client.post("/api/categories", json={"name": "ab"}).status_code == 422
    assert admin_client.post("/api/categories", json={"name": "x" * 41}).status_code == 422
    assert admin_client.post("/api/categories", json={"name": "{}"}).status_code == 422
    assert admin_client.post("/api/categories", json={}).status_code == 422


def test_create_duplicate(admin_client, sample):
    r = admin_client.post("/api/categories", json={"name": "HTML"})
    assert r.status_code == 409


def test_rename_keeps_questions(admin_client, sample):
    r = admin_client.patch(f"/api/categories/{sample['html']}", json={"name": "html5"})
    assert r.status_code == 200
    assert r.json() == {"id": sample["html"], "name": "html5", "question_count": 3}
    qs = admin_client.get("/api/questions", params={"category_id": sample["html"]}).json()
    assert {q["category"] for q in qs} == {"html5"}


def test_rename_conflict_and_missing(admin_client, sample):
    assert admin_client.patch(f"/api/categories/{sample['html']}", json={"name": "css"}).status_code == 409
    assert admin_client.patch("/api/categories/999", json={"name": "whatever"}).status_code == 404


def test_delete_cascades_to_questions(admin_client, sample):
    assert admin_client.delete(f"/api/categories/{sample['html']}").status_code == 204
    assert [c["name"] for c in admin_client.get("/api/categories").json()] == ["css"]
    assert len(admin_client.get("/api/questions").json()) == 1
    assert admin_client.delete(f"/api/categories/{sample['html']}").status_code == 404
