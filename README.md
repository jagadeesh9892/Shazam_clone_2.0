Shazam Clone 2.0

Minimal Shazam-like audio fingerprinting demo (separate project).

Requirements
- Python 3.8+
- numpy
- scipy
Shazam Clone 2.0
================

A multi-language music recognition system implementing Shazam-like fingerprinting and matching.

**Status**: ✅ Working end-to-end (Java backend + TypeScript client)

Features
--------
- Audio fingerprinting (zero-crossing rate based peak detection)
- Fast fingerprint matching via time-offset voting
- REST API for queries
- Multi-language implementation (Java, TypeScript, C)

Quick Start
-----------

### Prerequisites
- Java 21+, Maven 3.9
- Node.js 20+

### 1. Start Java Backend
```bash
cd java-backend
mvn clean package
java -jar target/shazam-backend-0.1.0.jar
```
Backend listens on `http://localhost:8080`

### 2. Run TypeScript Client
```bash
cd ts-client
npm install
npm run build
npm start
```

### Expected Output
```
Generating synthetic audio (440 Hz + 880 Hz tone)...
Processing audio and generating fingerprints...
Generated 615 fingerprints
Sending fingerprints to Java backend at http://localhost:8080/api/match...
Match results: [
  {
    "songId": 1,
    "title": "Song A (440+880Hz)",
    "artist": "Synthetic Demo",
    "bestOffset": -1,
    "votes": 1,
    "confidence": 0.0016260162601626016
  }
]
```

### 3. Build C Module (Optional)
```bash
cd c_module
make
./fingerprint
```

Project Structure
-----------------
- **java-backend/** — Spring Boot REST service for fingerprint matching
- **ts-client/** — TypeScript audio processor and client
- **c_module/** — C utility for fingerprint hashing
- **ARCHITECTURE.md** — Detailed design documentation

API Endpoints
-------------
- `POST /api/match` — Match fingerprints against the database
- `GET /api/stats` — Get index statistics

Technology Stack
----------------
- **Backend**: Java 21, Spring Boot 2.7.12, Maven
- **Client**: TypeScript, Node.js
- **Audio**: Zero-crossing rate peak detection
- **Storage**: In-memory HashMap (extensible to SQLite/RocksDB)

See [ARCHITECTURE.md](ARCHITECTURE.md) for full documentation, design decisions, and production recommendations.
