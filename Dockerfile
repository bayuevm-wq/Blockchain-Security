FROM python:3.10-slim

# System dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    git \
    nodejs \
    npm \
    && rm -rf /var/lib/apt/lists/*

# Install solc-select to dynamically manage solidity compilers
RUN pip install --no-cache-dir solc-select py-solc-x slither-analyzer

# Initialize default solc compilers
RUN solc-select install 0.8.20 && solc-select use 0.8.20

WORKDIR /app

# Install python packages
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code
COPY shared/ ./shared/
COPY services/ ./services/

EXPOSE 8000
