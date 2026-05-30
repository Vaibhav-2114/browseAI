from fastapi.testclient import TestClient

from backend.app import create_app


def test_health_endpoint():
    with TestClient(create_app()) as client:
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"


def test_models_endpoint():
    with TestClient(create_app()) as client:
        response = client.get("/api/settings/models")
        assert response.status_code == 200
        providers = response.json()["providers"]
        assert any(provider["id"] == "ollama" for provider in providers)

