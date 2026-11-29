def register(client, **kw):
    body = {"password": "secret-pass", "display_name": "Hisham", **kw}
    return client.post("/auth/register", json=body)


def test_health_reports_database(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["database"] == "sqlite"


def test_register_login_me_with_email(client):
    r = register(client, email="Player@Example.com")
    assert r.status_code == 201
    token = r.json()["access_token"]

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "player@example.com"

    r = client.post("/auth/login", json={"identifier": "player@example.com", "password": "secret-pass"})
    assert r.status_code == 200


def test_saudi_phone_is_normalized(client):
    assert register(client, phone="055 123 4567").status_code == 201
    r = client.post("/auth/login", json={"identifier": "+966551234567", "password": "secret-pass"})
    assert r.status_code == 200


def test_duplicate_and_bad_password(client):
    assert register(client, email="a@b.co").status_code == 201
    assert register(client, email="a@b.co").status_code == 409
    r = client.post("/auth/login", json={"identifier": "a@b.co", "password": "wrong-pass"})
    assert r.status_code == 401


def test_requires_identifier(client):
    assert register(client).status_code == 422


def test_me_requires_token(client):
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers={"Authorization": "Bearer junk"}).status_code == 401
