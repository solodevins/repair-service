from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    String, Text, ForeignKey, DateTime, Numeric, func
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class RepairRequest(Base):
    __tablename__ = "repair_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    device_id: Mapped[int] = mapped_column(
        ForeignKey("devices.id"),
        nullable=False
    )

    problem_description: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    diagnostic_result: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    status: Mapped[str] = mapped_column(
        String(50),
        default="accepted",
        nullable=False
    )

    estimated_cost: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 2),
        nullable=True
    )

    final_cost: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 2),
        nullable=True
    )

    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    device = relationship("Device", back_populates="repair_requests")

    status_history = relationship(
        "StatusHistory",
        back_populates="repair_request",
        cascade="all, delete-orphan"
    )
