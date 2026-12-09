from app.routers.clients import router as clients_router
from app.routers.devices import router as devices_router
from app.routers.repairs import router as repairs_router

__all__ = [
    "clients_router",
    "devices_router",
    "repairs_router",
]
