import hashlib
import hmac
import math
import os
import secrets
from datetime import datetime, timedelta
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .models import Driver, Farmer, ProduceBatch, Shipment, StorageReading, User, Vehicle, Warehouse
from .schemas import BatchCreate, LoginRequest, RegisterRequest, RouteRecommendationRequest

Base.metadata.create_all(bind=engine)
app = FastAPI(title="AgriChain API", version="1.0")
raw_origins = os.getenv("ALLOWED_ORIGINS", "*").strip()
allowed_origins = ["*"] if raw_origins == "*" else [o.strip() for o in raw_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=allowed_origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

JWT_SECRET = os.getenv("JWT_SECRET", "agrichain-hackathon-secret")


def password_hash(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 120_000).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, digest = stored.split("$", 1)
        candidate = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 120_000).hex()
        return hmac.compare_digest(candidate, digest)
    except ValueError:
        return False


def seed(db: Session):
    if db.query(User).first():
        return
    db.add_all([
        User(name="AgriChain Admin", email="admin@agrichain.demo", password_hash=password_hash("admin123"), role="Admin"),
        User(name="Ramesh Patil", email="farmer@agrichain.demo", password_hash=password_hash("farmer123"), role="Farmer"),
        Farmer(name="Ramesh Patil", contact="+91 98765 43210", location="Nashik, Maharashtra", latitude=19.9975, longitude=73.7898),
        Farmer(name="Sunita Deshmukh", contact="+91 98220 11842", location="Sinnar, Maharashtra", latitude=19.8456, longitude=74.0001),
    ])
    db.add_all([
        Warehouse(name="Nashik Cold Storage Hub", latitude=19.9975, longitude=73.7898, capacity=5000, occupied=1800, storage_type="Cold Storage", compatibility="Tomato, Onion, Potato, Leafy Vegetables"),
        Warehouse(name="Pune Central Agro Warehouse", latitude=18.5204, longitude=73.8567, capacity=8000, occupied=5200, storage_type="Controlled Atmosphere", compatibility="Tomato, Onion, Potato, Grapes"),
        Warehouse(name="Sinnar Rural Storage Point", latitude=19.8456, longitude=74.0001, capacity=3000, occupied=900, storage_type="Ventilated", compatibility="Potato, Onion, Garlic"),
    ])
    db.add_all([
        Vehicle(vehicle_type="Mini Truck", registration="MH-15-AA-1842", capacity_kg=1200, ground_clearance=215, turning_radius=5.2, refrigerated=False, insulated=True, fuel_efficiency=12.5, available=True),
        Vehicle(vehicle_type="Light Commercial Vehicle", registration="MH-12-BB-5621", capacity_kg=2500, ground_clearance=190, turning_radius=6.1, refrigerated=False, insulated=True, fuel_efficiency=10.0, available=True),
        Vehicle(vehicle_type="Medium Truck", registration="MH-14-CD-7783", capacity_kg=5000, ground_clearance=260, turning_radius=8.5, refrigerated=False, insulated=False, fuel_efficiency=7.5, available=True),
        Vehicle(vehicle_type="Heavy Truck", registration="MH-04-EF-2190", capacity_kg=12000, ground_clearance=310, turning_radius=11.2, refrigerated=False, insulated=False, fuel_efficiency=5.2, available=False),
        Vehicle(vehicle_type="Refrigerated Truck", registration="MH-12-GH-9912", capacity_kg=7000, ground_clearance=280, turning_radius=9.4, refrigerated=True, insulated=True, fuel_efficiency=6.0, available=True),
        Vehicle(vehicle_type="Insulated Vehicle", registration="MH-15-JK-4421", capacity_kg=3500, ground_clearance=230, turning_radius=7.0, refrigerated=False, insulated=True, fuel_efficiency=8.2, available=True),
    ])
    db.add_all([
        Driver(name="Vikram Shinde", contact="+91 97654 00118", licence="MH-NASHIK-28491", vehicle_id=2),
        Driver(name="Arjun Pawar", contact="+91 98902 77134", licence="MH-PUNE-55720", vehicle_id=5),
        Driver(name="Meena Kale", contact="+91 98501 66340", licence="MH-NASHIK-88415", vehicle_id=1),
    ])
    db.commit()
    farmer = db.query(Farmer).filter(Farmer.name == "Ramesh Patil").first()
    db.add(ProduceBatch(
        batch_id="AG-DEMO-001", farmer_id=farmer.id, vegetable="Tomato", category="Vegetable",
        quantity_kg=1000, harvest_date="2026-12-20", quality="A", expected_price=24,
        status="Registered",
    ))
    db.commit()


@app.get("/api/health")
def health():
    return {"status": "ok", "database": "connected", "mode": "synthetic"}


@app.post("/api/auth/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(400, "Email already registered")
    user = User(name=payload.name, email=payload.email, password_hash=password_hash(payload.password), role=payload.role)
    db.add(user); db.commit(); db.refresh(user)
    return {"token": f"demo-{user.id}", "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role}}


@app.post("/api/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")
    return {"token": f"demo-{user.id}", "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role}}


@app.on_event("startup")
def startup():
    db = next(get_db())
    seed(db)
    db.close()


@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db)):
    batches = db.query(ProduceBatch).all()
    warehouses = db.query(Warehouse).all()
    shipments = db.query(Shipment).all()
    return {
        "farmers": db.query(Farmer).count(),
        "batches": len(batches),
        "warehouses": len(warehouses),
        "available_capacity": sum(w.capacity - w.occupied for w in warehouses),
        "vehicles": db.query(Vehicle).count(),
        "active_shipments": len([s for s in shipments if s.status != "Delivered"]),
        "completed_deliveries": len([s for s in shipments if s.status == "Delivered"]),
        "delayed_shipments": len([s for s in shipments if s.status == "Delayed"]),
        "spoilage_alerts": 3,
        "retailer_inventory": 1840,
        "ngo_donations": 12,
        "compost_kg": 640,
    }


@app.post("/api/batches")
def create_batch(payload: BatchCreate, db: Session = Depends(get_db)):
    farmer = db.query(Farmer).filter(Farmer.name == payload.farmer_name).first()
    if not farmer:
        farmer = Farmer(name=payload.farmer_name, contact=payload.contact, location=payload.location, latitude=19.9975, longitude=73.7898)
        db.add(farmer); db.flush()
    batch_id = f"AG-{datetime.utcnow().strftime('%y%m%d')}-{secrets.token_hex(3).upper()}"
    batch = ProduceBatch(batch_id=batch_id, farmer_id=farmer.id, vegetable=payload.vegetable, category=payload.category,
                         quantity_kg=payload.quantity_kg, harvest_date=payload.harvest_date, quality=payload.quality,
                         expected_price=payload.expected_price)
    db.add(batch); db.commit(); db.refresh(batch)
    return {"id": batch.id, "batch_id": batch.batch_id, "status": batch.status, "vegetable": batch.vegetable,
            "quantity_kg": batch.quantity_kg, "farmer": farmer.name}


@app.get("/api/batches")
def list_batches(db: Session = Depends(get_db)):
    return [{"batch_id": b.batch_id, "vegetable": b.vegetable, "category": b.category, "quantity_kg": b.quantity_kg,
             "harvest_date": b.harvest_date, "quality": b.quality, "status": b.status,
             "farmer": b.farmer.name if b.farmer else ""} for b in db.query(ProduceBatch).all()]


@app.get("/api/warehouses")
def warehouses(db: Session = Depends(get_db)):
    return [{"id": w.id, "name": w.name, "latitude": w.latitude, "longitude": w.longitude,
             "capacity": w.capacity, "occupied": w.occupied, "available": w.capacity-w.occupied,
             "storage_type": w.storage_type, "compatibility": w.compatibility} for w in db.query(Warehouse).all()]


@app.post("/api/routes/recommend")
def recommend(payload: RouteRecommendationRequest, db: Session = Depends(get_db)):
    batch = db.query(ProduceBatch).filter(ProduceBatch.batch_id == payload.batch_id).first()
    quantity = batch.quantity_kg if batch else 1000
    vehicles = db.query(Vehicle).all()
    road_ratio = (payload.narrow_roads_km + payload.unpaved_roads_km) / max(payload.distance_km, 1)
    highway_ratio = payload.highway_km / max(payload.distance_km, 1)
    recommendations = []
    for vehicle in vehicles:
        if not vehicle.available or quantity > vehicle.capacity_kg:
            continue
        road_score = 92 - 28 * road_ratio - (18 if vehicle.capacity_kg > 7000 and payload.narrow_roads_km > 15 else 0)
        if vehicle.capacity_kg >= 7000 and highway_ratio > 0.6:
            road_score += 8
        road_score = max(10, min(100, road_score))
        capacity_score = max(20, 100 - abs(vehicle.capacity_kg - quantity) / max(quantity, 1) * 35)
        travel_hours = payload.distance_km / (55 if highway_ratio > .6 else 42)
        travel_score = max(20, 100 - travel_hours * 4)
        preservation_score = 96 if vehicle.refrigerated else (88 if vehicle.insulated else 68)
        fuel_score = min(100, vehicle.fuel_efficiency * 8)
        availability_score = 100 if vehicle.available else 0
        score = .25*road_score + .20*capacity_score + .20*travel_score + .15*preservation_score + .10*fuel_score + .10*availability_score
        recommendations.append({
            "vehicle_id": vehicle.id, "vehicle_type": vehicle.vehicle_type, "registration": vehicle.registration,
            "score": round(score, 1), "road_compatibility": round(road_score, 1),
            "capacity_compatibility": round(capacity_score, 1), "travel_hours": round(travel_hours, 1),
            "preservation": round(preservation_score, 1),
            "reason": "Best balance of route access, load fit and produce protection." if score > 75 else "Eligible but with route or efficiency trade-offs.",
            "limitations": "Narrow-road access may be limited." if payload.narrow_roads_km > 20 and vehicle.capacity_kg > 3000 else "None expected.",
        })
    recommendations.sort(key=lambda r: r["score"], reverse=True)
    return {"batch_id": payload.batch_id, "quantity_kg": quantity, "destination": payload.destination,
            "route_profile": {"distance_km": payload.distance_km, "narrow_roads_km": payload.narrow_roads_km,
                              "unpaved_roads_km": payload.unpaved_roads_km, "highway_km": payload.highway_km},
            "recommendations": recommendations[:3]}


@app.get("/api/vehicles")
def vehicles(db: Session = Depends(get_db)):
    return [{"id": v.id, "vehicle_type": v.vehicle_type, "registration": v.registration, "capacity_kg": v.capacity_kg,
             "ground_clearance": v.ground_clearance, "turning_radius": v.turning_radius,
             "refrigerated": v.refrigerated, "insulated": v.insulated, "fuel_efficiency": v.fuel_efficiency,
             "available": v.available} for v in db.query(Vehicle).all()]


@app.get("/api/drivers")
def drivers(db: Session = Depends(get_db)):
    return [{"id": d.id, "name": d.name, "contact": d.contact, "licence": d.licence, "vehicle_id": d.vehicle_id} for d in db.query(Driver).all()]


@app.get("/api/shipments")
def shipments(db: Session = Depends(get_db)):
    return [{"shipment_id": s.shipment_id, "batch_id": s.batch_id, "origin": s.origin, "destination": s.destination,
             "status": s.status, "progress": s.progress, "expected_hours": s.expected_hours,
             "actual_hours": s.actual_hours} for s in db.query(Shipment).all()]


@app.post("/api/shipments")
def create_shipment(vehicle_id: int, driver_id: int, batch_id: str, destination: str, db: Session = Depends(get_db)):
    shipment = Shipment(shipment_id=f"SHP-{secrets.token_hex(4).upper()}", batch_id=batch_id, vehicle_id=vehicle_id,
                        driver_id=driver_id, origin="Nashik", destination=destination, status="Assigned",
                        progress=0, expected_hours=6.0)
    db.add(shipment); db.commit(); db.refresh(shipment)
    return {"shipment_id": shipment.shipment_id, "status": shipment.status}


@app.post("/api/storage/simulate")
def simulate_storage(warehouse_id: int, db: Session = Depends(get_db)):
    reading = StorageReading(warehouse_id=warehouse_id, temperature=round(4.8 + secrets.randbelow(25)/10, 1),
                             humidity=round(72 + secrets.randbelow(100)/10, 1), stock_kg=1284.5, source="simulated")
    db.add(reading); db.commit()
    status = "Critical" if reading.temperature > 10 or reading.humidity > 82 else ("Warning" if reading.temperature > 8 or reading.humidity > 78 else "Optimal")
    return {"temperature": reading.temperature, "humidity": reading.humidity, "stock_kg": reading.stock_kg,
            "source": "simulated", "status": status}


@app.get("/api/inventory")
def inventory(db: Session = Depends(get_db)):
    return [{
        "batch_id": b.batch_id,
        "vegetable": b.vegetable,
        "quantity_kg": b.quantity_kg,
        "location": "Nashik Cold Storage Hub",
        "status": b.status,
        "shelf_life_days": 7 if b.vegetable.lower() == "tomato" else 14,
    } for b in db.query(ProduceBatch).all()]


@app.post("/api/vehicles")
def create_vehicle(vehicle_type: str, registration: str, capacity_kg: float, refrigerated: bool = False,
                   insulated: bool = False, db: Session = Depends(get_db)):
    vehicle = Vehicle(vehicle_type=vehicle_type, registration=registration, capacity_kg=capacity_kg,
                      ground_clearance=210, turning_radius=7.0, refrigerated=refrigerated,
                      insulated=insulated, fuel_efficiency=8.0, available=True)
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    return {"id": vehicle.id, "vehicle_type": vehicle.vehicle_type, "registration": vehicle.registration,
            "capacity_kg": vehicle.capacity_kg, "available": vehicle.available}


@app.post("/api/shipments/create")
def create_shipment_workflow(batch_id: str, vehicle_id: int, driver_id: int, destination: str,
                             db: Session = Depends(get_db)):
    shipment = Shipment(shipment_id=f"SHP-{secrets.token_hex(4).upper()}",
                        batch_id=batch_id, vehicle_id=vehicle_id, driver_id=driver_id,
                        origin="Nashik", destination=destination, status="Assigned",
                        progress=0, expected_hours=6.0)
    db.add(shipment)
    db.commit()
    db.refresh(shipment)
    return {"shipment_id": shipment.shipment_id, "status": shipment.status}


@app.patch("/api/shipments/{shipment_id}/status")
def update_shipment_status(shipment_id: str, status: str, progress: float = 0,
                           db: Session = Depends(get_db)):
    shipment = db.query(Shipment).filter(Shipment.shipment_id == shipment_id).first()
    if not shipment:
        raise HTTPException(404, "Shipment not found")
    shipment.status = status
    shipment.progress = progress
    if status == "Delivered":
        shipment.actual_hours = shipment.expected_hours
    db.commit()
    return {"shipment_id": shipment.shipment_id, "status": shipment.status, "progress": shipment.progress}


@app.get("/api/retailers")
def retailer_stock():
    return [
        {"id": 1, "name": "Pune Fresh Market", "vegetable": "Tomato", "received_kg": 800,
         "sold_kg": 380, "loss_kg": 20, "remaining_kg": 400, "status": "Surplus alert"},
        {"id": 2, "name": "Mumbai Organic Bazaar", "vegetable": "Onion", "received_kg": 600,
         "sold_kg": 510, "loss_kg": 15, "remaining_kg": 75, "status": "Normal"},
    ]


@app.post("/api/retailers/{retailer_id}/sales")
def update_retailer_sales(retailer_id: int, sold_kg: float, loss_kg: float = 0):
    remaining = max(0, 800 - sold_kg - loss_kg)
    return {"retailer_id": retailer_id, "sold_kg": sold_kg, "loss_kg": loss_kg,
            "remaining_kg": remaining, "status": "Surplus alert" if remaining > 300 else "Normal"}


@app.get("/api/spoilage")
def spoilage_assessment(db: Session = Depends(get_db)):
    return [{
        "batch_id": b.batch_id,
        "vegetable": b.vegetable,
        "storage_days": 5,
        "risk": "High" if b.vegetable.lower() == "tomato" else "Low",
        "freshness": "Fair" if b.vegetable.lower() == "tomato" else "Good",
        "action": "Separate stock and obtain authorized quality verification.",
        "quality_verified": False,
    } for b in db.query(ProduceBatch).all()]


@app.post("/api/spoilage/{batch_id}/verify")
def verify_quality(batch_id: str, safe_for_consumption: bool):
    return {"batch_id": batch_id, "quality_verified": True,
            "decision": "Eligible for NGO redistribution" if safe_for_consumption else "Eligible for composting"}


@app.get("/api/ngos")
def ngos():
    return [
        {"id": 1, "name": "Pune Community Pantry", "quantity_kg": 320,
         "quality_status": "Pending verification", "history": "8 collections"},
        {"id": 2, "name": "Nashik Food Relief", "quantity_kg": 180,
         "quality_status": "Verified for redistribution", "history": "5 collections"},
    ]


@app.post("/api/ngos/{ngo_id}/request")
def request_donation(ngo_id: int, quantity_kg: float, batch_id: str):
    return {"request_id": f"DON-{secrets.token_hex(3).upper()}",
            "ngo_id": ngo_id, "quantity_kg": quantity_kg, "batch_id": batch_id,
            "status": "Collection requested"}


@app.get("/api/compost")
def compost_records():
    return [
        {"id": "WASTE-004", "vegetable": "Mixed vegetables", "quantity_kg": 180,
         "partner": "GreenCycle Pune", "status": "Ready for collection"},
        {"id": "WASTE-007", "vegetable": "Leafy waste", "quantity_kg": 95,
         "partner": "Nashik Organics", "status": "Processing"},
    ]


@app.post("/api/compost/{waste_id}/collect")
def collect_compost(waste_id: str):
    return {"waste_id": waste_id, "status": "Collection confirmed",
            "redirected_kg": 180 if waste_id == "WASTE-004" else 95}
