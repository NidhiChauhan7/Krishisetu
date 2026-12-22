from pydantic import BaseModel


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(LoginRequest):
    name: str
    role: str = "Farmer"


class BatchCreate(BaseModel):
    farmer_name: str
    contact: str
    location: str = "Nashik, Maharashtra"
    vegetable: str
    category: str
    quantity_kg: float
    harvest_date: str
    quality: str = "A"
    expected_price: float


class RouteRecommendationRequest(BaseModel):
    batch_id: str
    destination: str
    distance_km: float
    narrow_roads_km: float = 0
    unpaved_roads_km: float = 0
    highway_km: float = 0
