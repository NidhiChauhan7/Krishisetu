from datetime import datetime
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(256))
    role: Mapped[str] = mapped_column(String(30))


class Farmer(Base):
    __tablename__ = "farmers"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    contact: Mapped[str] = mapped_column(String(30))
    location: Mapped[str] = mapped_column(String(120))
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)


class ProduceBatch(Base):
    __tablename__ = "produce_batches"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    batch_id: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    farmer_id: Mapped[int] = mapped_column(ForeignKey("farmers.id"))
    vegetable: Mapped[str] = mapped_column(String(80))
    category: Mapped[str] = mapped_column(String(40))
    quantity_kg: Mapped[float] = mapped_column(Float)
    harvest_date: Mapped[str] = mapped_column(String(20))
    quality: Mapped[str] = mapped_column(String(20))
    expected_price: Mapped[float] = mapped_column(Float)
    status: Mapped[str] = mapped_column(String(30), default="Registered")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    farmer: Mapped[Farmer] = relationship()


class Warehouse(Base):
    __tablename__ = "warehouses"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    capacity: Mapped[float] = mapped_column(Float)
    occupied: Mapped[float] = mapped_column(Float)
    storage_type: Mapped[str] = mapped_column(String(40))
    compatibility: Mapped[str] = mapped_column(String(160))


class Vehicle(Base):
    __tablename__ = "vehicles"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    vehicle_type: Mapped[str] = mapped_column(String(60))
    registration: Mapped[str] = mapped_column(String(30))
    capacity_kg: Mapped[float] = mapped_column(Float)
    ground_clearance: Mapped[float] = mapped_column(Float)
    turning_radius: Mapped[float] = mapped_column(Float)
    refrigerated: Mapped[bool] = mapped_column(Boolean, default=False)
    insulated: Mapped[bool] = mapped_column(Boolean, default=False)
    fuel_efficiency: Mapped[float] = mapped_column(Float)
    available: Mapped[bool] = mapped_column(Boolean, default=True)


class Driver(Base):
    __tablename__ = "drivers"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    contact: Mapped[str] = mapped_column(String(30))
    licence: Mapped[str] = mapped_column(String(40))
    vehicle_id: Mapped[int | None] = mapped_column(ForeignKey("vehicles.id"), nullable=True)


class Shipment(Base):
    __tablename__ = "shipments"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    shipment_id: Mapped[str] = mapped_column(String(40), unique=True)
    batch_id: Mapped[str] = mapped_column(String(40))
    vehicle_id: Mapped[int] = mapped_column(ForeignKey("vehicles.id"))
    driver_id: Mapped[int] = mapped_column(ForeignKey("drivers.id"))
    origin: Mapped[str] = mapped_column(String(120))
    destination: Mapped[str] = mapped_column(String(120))
    status: Mapped[str] = mapped_column(String(30), default="Assigned")
    progress: Mapped[float] = mapped_column(Float, default=0)
    expected_hours: Mapped[float] = mapped_column(Float)
    actual_hours: Mapped[float | None] = mapped_column(Float, nullable=True)


class StorageReading(Base):
    __tablename__ = "storage_readings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    warehouse_id: Mapped[int] = mapped_column(ForeignKey("warehouses.id"))
    temperature: Mapped[float] = mapped_column(Float)
    humidity: Mapped[float] = mapped_column(Float)
    stock_kg: Mapped[float] = mapped_column(Float)
    source: Mapped[str] = mapped_column(String(20), default="simulated")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
