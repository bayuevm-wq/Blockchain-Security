import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Float, Boolean, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from shared.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False, default="developer")  # developer, auditor, admin
    api_key_hash = Column(String, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    projects = relationship("Project", back_populates="owner", cascade="all, delete-orphan")

class Project(Base):
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    github_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="projects")
    contracts = relationship("Contract", back_populates="project", cascade="all, delete-orphan")

class Contract(Base):
    __tablename__ = "contracts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), nullable=True)
    name = Column(String, nullable=False)
    compiler_version = Column(String, nullable=True)
    source_code = Column(String, nullable=True)  # Full source code / JSON input
    bytecode = Column(String, nullable=True)     # Raw EVM bytecode (hex)
    address = Column(String, nullable=True, index=True)
    chain_id = Column(Integer, nullable=True)    # 1 for Ethereum, 56 BNB, 137 Polygon, 42161 Arbitrum
    is_verified = Column(Boolean, default=False)
    abi = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="contracts")
    scans = relationship("Scan", back_populates="contract", cascade="all, delete-orphan")
    simulations = relationship("Simulation", back_populates="contract", cascade="all, delete-orphan")

class Scan(Base):
    __tablename__ = "scans"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    contract_id = Column(UUID(as_uuid=True), ForeignKey("contracts.id", ondelete="CASCADE"), nullable=False)
    status = Column(String, default="queued")  # queued, scanning, completed, failed
    risk_score = Column(Float, nullable=True)  # Calculated score from 0.0 to 10.0
    scanner_version = Column(String, nullable=True)
    initiated_by = Column(UUID(as_uuid=True), nullable=True)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    contract = relationship("Contract", back_populates="scans")
    vulnerabilities = relationship("Vulnerability", back_populates="scan", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="scan", cascade="all, delete-orphan")

class Vulnerability(Base):
    __tablename__ = "vulnerabilities"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scan_id = Column(UUID(as_uuid=True), ForeignKey("scans.id", ondelete="CASCADE"), nullable=False)
    detector_id = Column(String, nullable=False)  # e.g., reentrancy, access-control-bypass
    severity = Column(String, nullable=False)    # critical, high, medium, low, optimization
    confidence = Column(String, nullable=False)  # high, medium, low
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    recommendation = Column(String, nullable=True)
    file_path = Column(String, nullable=True)
    line_start = Column(Integer, nullable=True)
    line_end = Column(Integer, nullable=True)
    code_snippet = Column(String, nullable=True)
    metadata = Column(JSON, nullable=True)       # AST node info, trace data, etc.
    created_at = Column(DateTime, default=datetime.utcnow)

    scan = relationship("Scan", back_populates="vulnerabilities")

class Simulation(Base):
    __tablename__ = "simulations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    contract_id = Column(UUID(as_uuid=True), ForeignKey("contracts.id", ondelete="CASCADE"), nullable=False)
    attack_type = Column(String, nullable=False)  # reentrancy, flashloan, MEV, oracle-manipulation
    payload = Column(JSON, nullable=False)
    status = Column(String, default="queued")     # queued, running, completed, failed
    success = Column(Boolean, nullable=True)      # True if exploit trace succeeded
    gas_used = Column(Integer, nullable=True)
    trace_log = Column(JSON, nullable=True)       # State transitions and call trace
    probability_score = Column(Float, nullable=True) # Success likelihood
    created_at = Column(DateTime, default=datetime.utcnow)

    contract = relationship("Contract", back_populates="simulations")

class Report(Base):
    __tablename__ = "reports"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scan_id = Column(UUID(as_uuid=True), ForeignKey("scans.id", ondelete="CASCADE"), nullable=False)
    file_url = Column(String, nullable=False)
    format = Column(String, nullable=False)      # pdf, html, json
    lang = Column(String, default="en")
    created_at = Column(DateTime, default=datetime.utcnow)

    scan = relationship("Scan", back_populates="reports")

class BlockchainEvent(Base):
    __tablename__ = "blockchain_events"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chain_id = Column(Integer, nullable=False)
    block_number = Column(Integer, nullable=False)
    transaction_hash = Column(String, nullable=False, index=True)
    contract_address = Column(String, nullable=True, index=True)
    event_type = Column(String, nullable=False)  # deployment, proxy_admin_change, high_value_tx
    details = Column(JSON, nullable=True)
    severity_flag = Column(String, default="info") # info, warning, alert
    detected_at = Column(DateTime, default=datetime.utcnow)
