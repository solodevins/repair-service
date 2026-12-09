from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Client, Device
from app.schemas.device import DeviceCreate, DeviceResponse

router = APIRouter(prefix="/api/devices", tags=["Devices"])


@router.post(
    "/",
    response_model=DeviceResponse,
    status_code=status.HTTP_201_CREATED
)
def create_device(
    device_data: DeviceCreate,
    db: Session = Depends(get_db)
):
    client = db.query(Client).filter(
        Client.id == device_data.client_id
    ).first()

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found"
        )

    existing_device = db.query(Device).filter(
        Device.serial_number == device_data.serial_number
    ).first()

    if existing_device:
        raise HTTPException(
            status_code=409,
            detail="Device with this serial number already exists"
        )

    device = Device(**device_data.model_dump())

    db.add(device)
    db.commit()
    db.refresh(device)

    return device


@router.get("/", response_model=list[DeviceResponse])
def get_devices(db: Session = Depends(get_db)):
    return db.query(Device).order_by(Device.id).all()


@router.get("/{device_id}", response_model=DeviceResponse)
def get_device(device_id: int, db: Session = Depends(get_db)):
    device = db.query(Device).filter(Device.id == device_id).first()

    if not device:
        raise HTTPException(
            status_code=404,
            detail="Device not found"
        )

    return device
