from fastapi import FastAPI

from app.routers import (
    clients_router,
    devices_router,
    repairs_router,
)

app = FastAPI(
    title="Repair Service API",
    description=(
        "API системы приёма техники в ремонт. "
        "Позволяет регистрировать клиентов, устройства, "
        "создавать заявки и отслеживать ход ремонта."
    ),
    version="1.0.0"
)

app.include_router(clients_router)
app.include_router(devices_router)
app.include_router(repairs_router)


@app.get("/", tags=["General"])
def root():
    return {
        "message": "Repair Service API",
        "status": "running",
        "documentation": "/docs"
    }


@app.get("/health", tags=["General"])
def health():
    return {
        "status": "healthy"
    }
