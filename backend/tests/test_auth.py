import sys
import os
import tempfile

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mktemp(suffix='.db')}"

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(__file__))))

import pytest
from fastapi.testclient import TestClient
from main import app
from models import init_db, SessionLocal, User, Base, engine
from auth import get_password_hash

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.drop_all(bind=engine)
    init_db()
    db = SessionLocal()
    user = User(
        username="testadmin",
        email="test@test.com",
        hashed_password=get_password_hash("testpass123"),
        role="admin",
    )
    db.add(user)
    db.commit()
    db.close()
    yield

def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

def test_login_success():
    res = client.post("/api/auth/login", data={"username": "testadmin", "password": "testpass123"})
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["user"]["username"] == "testadmin"
    assert data["user"]["role"] == "admin"

def test_login_failure():
    res = client.post("/api/auth/login", data={"username": "testadmin", "password": "wrongpass"})
    assert res.status_code == 401

def test_register():
    res = client.post("/api/auth/register", json={
        "username": "newuser",
        "email": "new@test.com",
        "password": "newpass123",
    })
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    assert data["user"]["username"] == "newuser"

def test_me_authenticated():
    login_res = client.post("/api/auth/login", data={"username": "testadmin", "password": "testpass123"})
    token = login_res.json()["access_token"]
    res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json()["username"] == "testadmin"

def test_me_unauthenticated():
    res = client.get("/api/auth/me")
    assert res.status_code == 401

def test_root():
    res = client.get("/")
    assert res.status_code == 200
    assert res.json()["service"] == "JAGO THREAT LENS"
