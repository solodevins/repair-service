import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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

# The browser UI is hosted separately (for example on GitHub Pages).
# Keep this API credential-free; set CORS_ORIGINS to a comma-separated
# allowlist when deploying outside a classroom/demo environment.
cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "*").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type"],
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
