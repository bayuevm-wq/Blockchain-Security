# Sentinel Security 🛡️
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![React](https://img.shields.io/badge/Next.js-14.1-black)
![Python](https://img.shields.io/badge/Python-3.11+-blue)
![Kotlin](https://img.shields.io/badge/Kotlin-Android-green)

**Sentinel Security** is an advanced, comprehensive Smart Contract and Blockchain Security Scanning & Monitoring Platform. It provides multi-layered analysis (static, symbolic, and bytecode) combined with AI-powered explanations, real-time threat monitoring, and an intuitive dashboard to safeguard Web3 ecosystems.

## 🌟 Key Features

- **Multi-Engine Scanner:** Thoroughly analyze smart contracts using static analysis, symbolic execution, and raw bytecode parsing.
- **AI-Powered Explanations:** Receive actionable, easy-to-understand explanations of complex vulnerabilities and mitigation strategies.
- **Real-time Monitoring:** Track live contract interactions, detect anomalous behaviors, and monitor ongoing security threats.
- **Interactive Dashboard:** A sleek, Next.js based UI to manage scans, visualize attack timelines, call graphs, and review comprehensive reports.
- **Mobile Companion App:** An Android application to receive critical security alerts and monitor project health on the go.
- **Comprehensive Reporting:** Generate detailed security audit reports automatically.

## 🏗️ Architecture

The platform is built using a modern, microservices-based architecture:

- **Frontend (Web):** Next.js 14, React 18, TailwindCSS, Zustand, Framer Motion, and Recharts.
- **Mobile App:** Native Android App built with Kotlin and Jetpack Compose.
- **Backend Services (Python/FastAPI):**
  - `core_api`: Central API gateway and orchestration.
  - `scanner`: Multi-layered smart contract analysis engine.
  - `ai_explanation`: LLM-based vulnerability explanation and remediation.
  - `monitoring`: Real-time blockchain activity tracker.
  - `report_gen`: Automated audit report generation.
- **Infrastructure:** Docker & Kubernetes ready for scalable deployment.

## 📁 Repository Structure

```text
Blockchain-Security/
├── android/            # Native Android companion app
├── app/                # Next.js web application frontend
├── components/         # React UI components & visualizations
├── services/           # Python microservices
│   ├── ai_explanation/ # AI analysis and remediation service
│   ├── core_api/       # Main API orchestration
│   ├── monitoring/     # Real-time threat tracker
│   ├── report_gen/     # Audit report generator
│   └── scanner/        # Smart contract vulnerability scanner
├── shared/             # Shared Python models, schemas, and database logic
├── docs/               # Documentation and Threat Models
├── k8s/                # Kubernetes deployment configurations
├── docker-compose.yml  # Docker compose for local development
└── package.json        # Frontend dependencies
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Python (v3.11+)
- Docker & Docker Compose

### Local Development Setup

**1. Clone the repository**
```bash
git clone https://github.com/bayuevm-wq/Blockchain-Security.git
cd Blockchain-Security
```

**2. Start Backend Services (via Docker)**
```bash
docker-compose up -d
```

**3. Install Frontend Dependencies**
```bash
npm install
```

**4. Run the Web Dashboard**
```bash
npm run dev
```
Navigate to `http://localhost:3000` to access the dashboard.

## 🛡️ Threat Model
Review our detailed threat modeling and security posture in [docs/threat_model.md](./docs/threat_model.md).

## 📄 License
This project is licensed under the MIT License.
