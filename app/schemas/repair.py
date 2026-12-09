from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


REPAIR_STATUSES = [
    "accepted",
    "diagnostics",
    "awaiting_approval",
    "awaiting_parts",
    "in_repair",
    "ready_for_pickup",
    "issued",
    "rejected",
]


class RepairCreate(BaseModel):
    device_id: int
    problem_description: str = Field(min_length=5)


class RepairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    device_id: int
    problem_description: str
    diagnostic_result: str | None
    status: str
    estimated_cost: Decimal | None
    final_cost: Decimal | None
    received_at: datetime
    completed_at: datetime | None


class RepairStatusUpdate(BaseModel):
    status: str
    comment: str | None = None


class RepairDiagnosticsUpdate(BaseModel):
    diagnostic_result: str = Field(min_length=3)


class RepairCostUpdate(BaseModel):
    estimated_cost: Decimal | None = Field(default=None, ge=0)
    final_cost: Decimal | None = Field(default=None, ge=0)
