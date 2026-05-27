from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from uuid import UUID
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: UUID
    role: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

# Contract schemas
class ContractCreate(BaseModel):
    name: str
    compiler_version: Optional[str] = None
    source_code: Optional[str] = None
    bytecode: Optional[str] = None
    address: Optional[str] = None
    chain_id: Optional[int] = None
    is_verified: Optional[bool] = False
    project_id: Optional[UUID] = None

class ContractResponse(BaseModel):
    id: UUID
    project_id: Optional[UUID] = None
    name: str
    compiler_version: Optional[str] = None
    source_code: Optional[str] = None
    bytecode: Optional[str] = None
    address: Optional[str] = None
    chain_id: Optional[int] = None
    is_verified: bool
    abi: Optional[Any] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Scan schemas
class ScanCreate(BaseModel):
    contract_id: UUID

class ScanResponse(BaseModel):
    id: UUID
    contract_id: UUID
    status: str
    risk_score: Optional[float] = None
    scanner_version: Optional[str] = None
    started_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class VulnerabilityBase(BaseModel):
    detector_id: str
    severity: str
    confidence: str
    title: str
    description: str
    recommendation: Optional[str] = None
    file_path: Optional[str] = None
    line_start: Optional[int] = None
    line_end: Optional[int] = None
    code_snippet: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

class VulnerabilityResponse(VulnerabilityBase):
    id: UUID
    scan_id: UUID
    created_at: datetime

    class Config:
        from_attributes = True

# Simulation schemas
class SimulationCreate(BaseModel):
    contract_id: UUID
    attack_type: str
    payload: Dict[str, Any]

class SimulationResponse(BaseModel):
    id: UUID
    contract_id: UUID
    attack_type: str
    payload: Dict[str, Any]
    status: str
    success: Optional[bool] = None
    gas_used: Optional[int] = None
    trace_log: Optional[Any] = None
    probability_score: Optional[float] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Report schemas
class ReportResponse(BaseModel):
    id: UUID
    scan_id: UUID
    file_url: str
    format: str
    lang: str
    created_at: datetime

    class Config:
        from_attributes = True

# Event schemas
class EventBase(BaseModel):
    chain_id: int
    block_number: int
    transaction_hash: str
    contract_address: Optional[str] = None
    event_type: str
    details: Optional[Dict[str, Any]] = None
    severity_flag: str = "info"

class EventResponse(EventBase):
    id: UUID
    detected_at: datetime

    class Config:
        from_attributes = True
