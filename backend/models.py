from pydantic import BaseModel, EmailStr, Field
from typing import Optional, Dict, List
from datetime import datetime

# Auth Models
class SignUpRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = None

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
    user_id: Optional[str] = None  # Deprecated, kept for backwards compatibility
    email: Optional[str] = None  # Deprecated, kept for backwards compatibility
    org_id: Optional[str] = None  # Deprecated, kept for backwards compatibility

# Scoring Models
class PromptAnalysisRequest(BaseModel):
    content: str = Field(min_length=10, max_length=5000)

class ScoreBreakdown(BaseModel):
    clarity: float
    objective: float
    specificity: float
    structure: float
    context: float
    constraints: float
    task_breakdown: float
    completeness: float

class PromptAnalysisResponse(BaseModel):
    id: str
    content: str
    scores: ScoreBreakdown
    total_score: float
    suggestions: List[str]
    created_at: datetime

# Organization Models
class OrgMemberResponse(BaseModel):
    user_id: str
    email: str
    role: str
    created_at: datetime

class AddMemberRequest(BaseModel):
    email: EmailStr
    role: str = "member"

# Subscription Models
class PlanInfo(BaseModel):
    plan: str
    monthly_limit: int
    current_usage: int
    period_end: Optional[datetime] = None
    stripe_customer_id: Optional[str] = None

class UpgradePlanRequest(BaseModel):
    plan: str  # "pro" or "enterprise"

# Export Models
class ExportFormat(BaseModel):
    format: str  # "csv" or "json"


