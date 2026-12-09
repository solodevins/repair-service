def create_test_client(client):
    response = client.post(
        "/api/clients/",
        json={
            "full_name": "Тестовый Клиент",
            "phone": "+79990000010",
            "email": "test@example.com"
        }
    )

    return response.json()["id"]


def test_create_device(client):
    client_id = create_test_client(client)

    response = client.post(
        "/api/devices/",
        json={
            "client_id": client_id,
            "device_type": "Ноутбук",
            "manufacturer": "ASUS",
            "model": "TUF Gaming A15",
            "serial_number": "ASUS-TEST-100"
        }
    )

    assert response.status_code == 201
    assert response.json()["manufacturer"] == "ASUS"


def test_create_device_for_nonexistent_client(client):
    response = client.post(
        "/api/devices/",
        json={
            "client_id": 999,
            "device_type": "Ноутбук",
            "manufacturer": "ASUS",
            "model": "TUF Gaming A15",
            "serial_number": "ASUS-TEST-101"
        }
    )

    assert response.status_code == 404


def test_duplicate_device_serial_number(client):
    client_id = create_test_client(client)

    device_data = {
        "client_id": client_id,
        "device_type": "Ноутбук",
        "manufacturer": "ASUS",
        "model": "TUF Gaming A15",
        "serial_number": "ASUS-TEST-102"
    }

    first_response = client.post("/api/devices/", json=device_data)
    second_response = client.post("/api/devices/", json=device_data)

    assert first_response.status_code == 201
    assert second_response.status_code == 409
