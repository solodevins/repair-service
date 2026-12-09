from pydantic import BaseModel, ConfigDict, Field


class DeviceCreate(BaseModel):
    client_id: int
    device_type: str = Field(min_length=2, max_length=50)
    manufacturer: str = Field(min_length=1, max_length=100)
    model: str = Field(min_length=1, max_length=100)
    serial_number: str = Field(min_length=1, max_length=100)


class DeviceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    client_id: int
    device_type: str
    manufacturer: str
    model: str
    serial_number: str
