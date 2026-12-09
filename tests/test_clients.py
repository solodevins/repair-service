def test_create_client(client):
    response = client.post(
        "/api/clients/",
        json={
            "full_name": "Иванов Иван Иванович",
            "phone": "+79990000001",
            "email": "ivan@example.com"
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert data["full_name"] == "Иванов Иван Иванович"
    assert data["phone"] == "+79990000001"
    assert data["email"] == "ivan@example.com"
    assert "id" in data


def test_get_clients(client):
    client.post(
        "/api/clients/",
        json={
            "full_name": "Петров Петр Петрович",
            "phone": "+79990000002",
            "email": "petrov@example.com"
        }
    )

    response = client.get("/api/clients/")

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_duplicate_client_phone(client):
    client_data = {
        "full_name": "Иванов Иван Иванович",
        "phone": "+79990000003",
        "email": "ivan@example.com"
    }

    first_response = client.post("/api/clients/", json=client_data)
    second_response = client.post("/api/clients/", json=client_data)

    assert first_response.status_code == 201
    assert second_response.status_code == 409


def test_get_nonexistent_client(client):
    response = client.get("/api/clients/999")

    assert response.status_code == 404
