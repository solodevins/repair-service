def create_test_device(client):
    client_response = client.post(
        "/api/clients/",
        json={
            "full_name": "Тестовый Клиент",
            "phone": "+79990000020",
            "email": "repair@example.com"
        }
    )

    client_id = client_response.json()["id"]

    device_response = client.post(
        "/api/devices/",
        json={
            "client_id": client_id,
            "device_type": "Ноутбук",
            "manufacturer": "ASUS",
            "model": "TUF Gaming A15",
            "serial_number": "ASUS-REPAIR-001"
        }
    )

    return device_response.json()["id"]


def test_create_repair(client):
    device_id = create_test_device(client)

    response = client.post(
        "/api/repairs/",
        json={
            "device_id": device_id,
            "problem_description": "Ноутбук перегревается"
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert data["device_id"] == device_id
    assert data["status"] == "accepted"


def test_create_repair_for_nonexistent_device(client):
    response = client.post(
        "/api/repairs/",
        json={
            "device_id": 999,
            "problem_description": "Неисправность устройства"
        }
    )

    assert response.status_code == 404


def test_update_repair_status(client):
    device_id = create_test_device(client)

    repair_response = client.post(
        "/api/repairs/",
        json={
            "device_id": device_id,
            "problem_description": "Ноутбук перегревается"
        }
    )

    repair_id = repair_response.json()["id"]

    response = client.patch(
        f"/api/repairs/{repair_id}/status",
        json={
            "status": "diagnostics",
            "comment": "Передано на диагностику"
        }
    )

    assert response.status_code == 200
    assert response.json()["status"] == "diagnostics"


def test_invalid_repair_status(client):
    device_id = create_test_device(client)

    repair_response = client.post(
        "/api/repairs/",
        json={
            "device_id": device_id,
            "problem_description": "Ноутбук перегревается"
        }
    )

    repair_id = repair_response.json()["id"]

    response = client.patch(
        f"/api/repairs/{repair_id}/status",
        json={
            "status": "unknown_status",
            "comment": "Некорректный статус"
        }
    )

    assert response.status_code == 400


def test_repair_status_history(client):
    device_id = create_test_device(client)

    repair_response = client.post(
        "/api/repairs/",
        json={
            "device_id": device_id,
            "problem_description": "Ноутбук перегревается"
        }
    )

    repair_id = repair_response.json()["id"]

    client.patch(
        f"/api/repairs/{repair_id}/status",
        json={
            "status": "diagnostics",
            "comment": "Начата диагностика"
        }
    )

    response = client.get(
        f"/api/repairs/{repair_id}/history"
    )

    assert response.status_code == 200

    history = response.json()

    assert len(history) == 2
    assert history[0]["new_status"] == "accepted"
    assert history[1]["old_status"] == "accepted"
    assert history[1]["new_status"] == "diagnostics"
