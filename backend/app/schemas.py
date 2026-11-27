from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator

ALLOWED_PROVIDERS = {"OpenAI", "Anthropic", "Groq", "Gemini", "Ollama"}

ALLOWED_TIERS = {"Standard (60 rpm)", "Burst (300 rpm)", "Enterprise (1000 rpm)"}

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_-]+$")
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)


class UserLogin(BaseModel):
    identifier: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=1, max_length=72)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=72)
    new_password: str = Field(..., min_length=8, max_length=72)


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    role: str

    class Config:
        from_attributes = True


class AgentCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    provider: str
    rate_limit_tier: str
    system_prompt: str = Field(..., min_length=5, max_length=8000)
    api_key: str = Field(..., min_length=8, max_length=256)

    @field_validator("provider")
    @classmethod
    def validate_provider(cls, v: str) -> str:
        if v not in ALLOWED_PROVIDERS:
            raise ValueError(f"Provider must be one of: {', '.join(sorted(ALLOWED_PROVIDERS))}")
        return v

    @field_validator("rate_limit_tier")
    @classmethod
    def validate_tier(cls, v: str) -> str:
        if v not in ALLOWED_TIERS:
            raise ValueError(f"Tier must be one of: {', '.join(sorted(ALLOWED_TIERS))}")
        return v


class AgentOut(BaseModel):
    id: int
    owner_id: int
    owner_username: Optional[str] = None
    name: str
    provider: str
    rate_limit_tier: str
    system_prompt: str
    masked_api_key: str
    status: str
    created_at: datetime


class EvaluateRequest(BaseModel): # if none then it will test using system prompt
    test_prompt: Optional[str] = Field(default=None, max_length=8000)


class FindingOut(BaseModel):
    category: str
    rule: str
    severity: str
    redacted_match: str


class EvaluateResponse(BaseModel):
    agent_id: int
    verdict: str
    score: int
    findings: List[FindingOut]


class AgentStatusUpdate(BaseModel):
    status: str = Field(..., pattern=r"^(active|revoked)$")


class AuditLogOut(BaseModel):
    id: int
    actor_id: Optional[int]
    agent_id: Optional[int]
    action: str
    verdict: Optional[str]
    details: Optional[Any]
    created_at: datetime

    class Config:
        from_attributes = True