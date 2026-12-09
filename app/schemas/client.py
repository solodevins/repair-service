from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, EmailStr


class ClientCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    phone: str = Field(min_length=5, max_length=20)
    email: EmailStr | None = None


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    phone: str
    email: str | None
    created_at: datetime
