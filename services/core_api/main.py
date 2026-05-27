import os
import uuid
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, Depends, HTTPException, status, Security, WebSocket, WebSocketDisconnect
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm, APIKeyHeader
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

# Shared components imports
from shared.database import get_db, AsyncSessionLocal
from shared.models import User, Contract, Scan, Vulnerability, Simulation, Report, BlockchainEvent
from shared.schemas import UserCreate, UserResponse, ContractCreate, ContractResponse, ScanResponse, VulnerabilityResponse, SimulationCreate, SimulationResponse, ReportResponse
from shared.queue import event_bus
from services.report_gen.main import ReportGenerator
from services.scanner.risk import RiskScoringEngine

# Configurations
SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-blockchain-security-key-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

app = FastAPI(
    title="Smart Contract Security Scanner Core API",
    description="Enterprise API for Solidity Static Analysis, Symbolic Path Solving, and Fork Simulations.",
    version="1.0.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Authentication logic
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")
api_key_header = APIKeyHeader(name="X-API-KEY", auto_error=False)

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=15))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalars().first()
    if user is None:
        raise credentials_exception
    return user

def require_role(allowed_roles: List[str]):
    async def role_dependency(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions to perform this operation."
            )
        return current_user
    return role_dependency

# WebSocket Connection Manager for Real-Time monitoring dashboard notifications
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: Dict[str, Any]):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                pass

manager = ConnectionManager()

# Background task listener to broadcast scanner event messages over websockets
async def monitor_event_bus():
    # Publish worker handler to broadcast results on websocket connection
    async def scan_completed_ws_handler(message: dict):
        await manager.broadcast({
            "type": "SCAN_COMPLETED",
            "data": message
        })

    async def block_monitor_ws_handler(message: dict):
        await manager.broadcast({
            "type": "NEW_BLOCK_EVENT",
            "data": message
        })

    await event_bus.subscribe("scan-results", "api-gateway-group", scan_completed_ws_handler)
    await event_bus.subscribe("blockchain-events", "api-gateway-group", block_monitor_ws_handler)

@app.on_event("startup")
async def startup_event():
    await event_bus.start()
    asyncio.create_task(monitor_event_bus())

# API ENDPOINTS

@app.get("/health", tags=["System"])
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

@app.post("/token", tags=["Auth"])
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == form_data.username))
    user = result.scalars().first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/api/v1/auth/register", response_model=UserResponse, tags=["Auth"])
async def register_user(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user_in.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="User with this email already exists.")
        
    hashed_pwd = get_password_hash(user_in.password)
    new_user = User(
        email=user_in.email,
        password_hash=hashed_pwd,
        role="developer"
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return new_user

@app.post("/api/v1/contracts/scan", response_model=ScanResponse, tags=["Scanner"])
async def scan_contract(
    contract_in: ContractCreate,
    current_user: User = Depends(require_role(["developer", "auditor", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Uploads contract details and queues a multi-engine security scan."""
    # 1. Store contract in DB
    new_contract = Contract(
        project_id=contract_in.project_id,
        name=contract_in.name,
        compiler_version=contract_in.compiler_version,
        source_code=contract_in.source_code,
        bytecode=contract_in.bytecode,
        address=contract_in.address,
        chain_id=contract_in.chain_id,
        is_verified=contract_in.is_verified
    )
    db.add(new_contract)
    await db.commit()
    await db.refresh(new_contract)

    # 2. Store scan record
    new_scan = Scan(
        contract_id=new_contract.id,
        status="queued",
        initiated_by=current_user.id
    )
    db.add(new_scan)
    await db.commit()
    await db.refresh(new_scan)

    # 3. Publish scanning request via Event Bus (Kafka)
    await event_bus.publish(
        topic="scan-requests",
        key=str(new_scan.id),
        message={
            "scan_id": str(new_scan.id),
            "contract_id": str(new_contract.id)
        }
    )

    return new_scan

@app.get("/api/v1/scans/{scan_id}", response_model=ScanResponse, tags=["Scanner"])
async def get_scan_status(
    scan_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    scan = await db.get(Scan, scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan job not found.")
    return scan

@app.get("/api/v1/scans/{scan_id}/vulnerabilities", response_model=List[VulnerabilityResponse], tags=["Scanner"])
async def get_scan_vulnerabilities(
    scan_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Vulnerability).where(Vulnerability.scan_id == scan_id))
    return result.scalars().all()

@app.post("/api/v1/simulations/run", response_model=SimulationResponse, tags=["Simulator"])
async def run_simulation(
    sim_in: SimulationCreate,
    current_user: User = Depends(require_role(["auditor", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Triggers an isolated fork exploit simulation against target contract."""
    from services.simulation.simulator import AttackSimulator
    
    # 1. Find contract details
    contract = await db.get(Contract, sim_in.contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found.")

    # 2. Launch simulation
    simulator = AttackSimulator()
    sim_res = await simulator.run_simulation(
        target_address=contract.address or "0xTarget",
        attack_type=sim_in.attack_type,
        payload=sim_in.payload
    )

    new_sim = Simulation(
        contract_id=contract.id,
        attack_type=sim_in.attack_type,
        payload=sim_in.payload,
        status="completed",
        success=sim_res["success"],
        gas_used=sim_res["gas_used"],
        trace_log=sim_res["trace_log"],
        probability_score=sim_res["probability_score"]
    )
    db.add(new_sim)
    await db.commit()
    await db.refresh(new_sim)
    
    return new_sim

@app.get("/api/v1/scans/{scan_id}/export", tags=["Reports"])
async def export_report(
    scan_id: uuid.UUID,
    format: str = "html",
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Compiles and exports security audit report (html, json formats)."""
    scan = await db.get(Scan, scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found.")
        
    contract = await db.get(Contract, scan.contract_id)
    
    # Fetch vulnerabilities
    v_res = await db.execute(select(Vulnerability).where(Vulnerability.scan_id == scan.id))
    vulns = v_res.scalars().all()
    vuln_dicts = [v.__dict__ for v in vulns]

    # Reconstruct risk metadata
    meta = {
        "is_proxy": "proxy" in (contract.name or "").lower(),
        "has_owner": True,
        "function_count": 12
    }
    scorer = RiskScoringEngine(vuln_dicts, meta)
    risk_data = scorer.calculate_score()

    generator = ReportGenerator(
        scan_data={"id": scan.id, "contract_id": scan.contract_id, "target_address": contract.address},
        vulnerabilities=vuln_dicts,
        risk_data=risk_data
    )

    if format.lower() == "json":
        return generator.generate_json()
    else:
        # Default HTML
        from fastapi.responses import HTMLResponse
        return HTMLResponse(content=generator.generate_html())

# WebSocket Channel Endpoint for real-time monitoring and scan notifications
@app.websocket("/api/v1/monitor/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep-alive loop, receives client heartbeats
            data = await websocket.receive_text()
            await websocket.send_json({"type": "PONG", "timestamp": datetime.utcnow().isoformat()})
    except WebSocketDisconnect:
        manager.disconnect(websocket)
