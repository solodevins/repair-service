from app.database import Base, engine
from app.models import Client, Device, RepairRequest, StatusHistory


def init_database():
    Base.metadata.create_all(bind=engine)
    print("Таблицы базы данных успешно созданы.")


if __name__ == "__main__":
    init_database()
