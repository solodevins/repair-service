from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Device, RepairRequest, StatusHistory
from app.schemas.repair import (
    RepairCreate,
    RepairResponse,
    RepairStatusUpdate,
    RepairDiagnosticsUpdate,
    RepairCostUpdate,
    REPAIR_STATUSES,
)
from app.schemas.status import StatusHistoryResponse

router = APIRouter(prefix="/api/repairs", tags=["Repairs"])


@router.post(
    "/",
    response_model=RepairResponse,
    status_code=status.HTTP_201_CREATED
)
def create_repair(
    repair_data: RepairCreate,
    db: Session = Depends(get_db)
):
    device = db.query(Device).filter(
        Device.id == repair_data.device_id
    ).first()

    if not device:
        raise HTTPException(
            status_code=404,
            detail="Device not found"
        )

    repair = RepairRequest(**repair_data.model_dump())

    db.add(repair)
    db.flush()

    history = StatusHistory(
        request_id=repair.id,
        old_status=None,
        new_status="accepted",
        comment="Repair request created"
    )

    db.add(history)
    db.commit()
    db.refresh(repair)

    return repair


@router.get("/", response_model=list[RepairResponse])
def get_repairs(db: Session = Depends(get_db)):
    return db.query(RepairRequest).order_by(
        RepairRequest.id
    ).all()


@router.get("/{repair_id}", response_model=RepairResponse)
def get_repair(repair_id: int, db: Session = Depends(get_db)):
    repair = db.query(RepairRequest).filter(
        RepairRequest.id == repair_id
    ).first()

    if not repair:
        raise HTTPException(
            status_code=404,
            detail="Repair request not found"
        )

    return repair


@router.patch("/{repair_id}/status", response_model=RepairResponse)
def update_repair_status(
    repair_id: int,
    status_data: RepairStatusUpdate,
    db: Session = Depends(get_db)
):
    repair = db.query(RepairRequest).filter(
        RepairRequest.id == repair_id
    ).first()

    if not repair:
        raise HTTPException(
            status_code=404,
            detail="Repair request not found"
        )

    if status_data.status not in REPAIR_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Allowed values: {REPAIR_STATUSES}"
        )

    if repair.status == status_data.status:
        raise HTTPException(
            status_code=400,
            detail="The repair request already has this status"
        )

    old_status = repair.status
    repair.status = status_data.status

    history = StatusHistory(
        request_id=repair.id,
        old_status=old_status,
        new_status=status_data.status,
        comment=status_data.comment
    )

    db.add(history)

    if status_data.status == "issued":
        repair.completed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(repair)

    return repair


@router.patch(
    "/{repair_id}/diagnostics",
    response_model=RepairResponse
)
def update_diagnostics(
    repair_id: int,
    diagnostics_data: RepairDiagnosticsUpdate,
    db: Session = Depends(get_db)
):
    repair = db.query(RepairRequest).filter(
        RepairRequest.id == repair_id
    ).first()

    if not repair:
        raise HTTPException(
            status_code=404,
            detail="Repair request not found"
        )

    repair.diagnostic_result = diagnostics_data.diagnostic_result

    db.commit()
    db.refresh(repair)

    return repair


@router.patch("/{repair_id}/cost", response_model=RepairResponse)
def update_repair_cost(
    repair_id: int,
    cost_data: RepairCostUpdate,
    db: Session = Depends(get_db)
):
    repair = db.query(RepairRequest).filter(
        RepairRequest.id == repair_id
    ).first()

    if not repair:
        raise HTTPException(
            status_code=404,
            detail="Repair request not found"
        )

    repair.estimated_cost = cost_data.estimated_cost
    repair.final_cost = cost_data.final_cost

    db.commit()
    db.refresh(repair)

    return repair


@router.get(
    "/{repair_id}/history",
    response_model=list[StatusHistoryResponse]
)
def get_repair_history(
    repair_id: int,
    db: Session = Depends(get_db)
):
    repair = db.query(RepairRequest).filter(
        RepairRequest.id == repair_id
    ).first()

    if not repair:
        raise HTTPException(
            status_code=404,
            detail="Repair request not found"
        )

    return db.query(StatusHistory).filter(
        StatusHistory.request_id == repair_id
    ).order_by(StatusHistory.changed_at, StatusHistory.id).all()
