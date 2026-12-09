from datetime import datetime

from pydantic import BaseModel, ConfigDict


class StatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    request_id: int
    old_status: str | None
    new_status: str
    comment: str | None
    changed_at: datetime
