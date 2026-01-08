ARCHITECTURE & IMPLEMENTATION SUMMARY
======================================

This project implements a Shazam-like music recognition system in multiple languages:
Java (Spring Boot), TypeScript (Node.js), and C (performance module).

## Project Structure

```
shazam_clone_2.0/
├── java-backend/               # Spring Boot REST API service
│   ├── pom.xml                # Maven dependencies
│   ├── src/main/java/com/example/shazam/
│   │   ├── Application.java    # Spring Boot entry point
│   │   ├── controller/         # REST API endpoints
│   │   │   └── MatchController.java
│   │   └── service/            # Business logic
│   │       └── FingerprintService.java
│   └── src/main/resources/
│       └── application.properties
├── ts-client/                  # TypeScript audio fingerprinting & client
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts           # Main client that generates fingerprints & sends to backend
│   │   └── audioProcessor.ts  # Audio processing: zero-crossing rate, simple peak detection
│   └── dist/                  # Compiled JS (after build)
├── c_module/                   # C helper for fingerprint hashing
│   ├── fingerprint.c          # Pack (f1, f2, dt) into 64-bit hash with FNV-1a
│   ├── Makefile
│   └── README.md
└── README.md                  # Project overview

```

## How It Works

### 1. TypeScript Client (Audio Processing & Fingerprinting)
- **Synthetic Audio Generation**: Creates a 3-second audio signal at 440 Hz + 880 Hz
- **Preprocessing**: RMS normalization to a target level (0.1)
- **Peak Detection**: Uses zero-crossing rate (ZCR) to estimate frequency content per frame
- **Fingerprinting**: For each peak, pairs it with next K peaks (fan-out) with time delta (1-10 frames)
  - Hash format: `freq1|freq2|delta_time` (string)
  - Example: `"50|51|1"`, `"75|90|5"`

### 2. Java Spring Boot Backend (Fingerprint Matching)
- **In-Memory Index**: Maps fingerprint hashes → list of (song_id, time_offset)
- **REST API**:
  - `POST /api/match`: Accept array of fingerprints {hash, time}
  - `GET /api/stats`: Returns index statistics
- **Matching Algorithm**:
  - For each query fingerprint hash, look up candidate matches from the index
  - Count votes for each (song_id, time_offset) pair
  - Compute confidence = (matching hashes) / (total query hashes)
  - Return top-K results sorted by confidence

### 3. C Module (Performance Helper)
- Simple 64-bit hash function (FNV-1a) to pack (freq1, freq2, dt) for optimal storage
- Can be linked as JNI to Java backend or called from Node.js via native binding
- Example: `pack_and_hash(440, 880, 5)` → 64-bit integer

## Technology Stack

**Backend**: Java 21, Spring Boot 2.7.12, Maven 3.9
**Client**: TypeScript, Node.js 25
**Storage**: In-memory HashMap (prototype) / SQLite (via JDBC)
**Audio**: Zero-crossing rate estimation (no external audio lib needed)
**Performance**: C module (optional JNI binding)

## Running the System

### Prerequisites
- Java 21+ with Maven 3.9
- Node.js 20+

### Step 1: Start Java Backend
```bash
cd java-backend
mvn clean package
java -jar target/shazam-backend-0.1.0.jar
# Listens on http://localhost:8080
```

### Step 2: Run TypeScript Client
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

### Build C Module
```bash
cd c_module
make
./fingerprint
# Output: hash=<64-bit integer>
```

## Design Decisions

### 1. Audio Processing (TypeScript)
- **Why Zero-Crossing Rate?** Lightweight, no FFT overhead, reasonable frequency estimation
- **Why Synthetic Audio?** Avoids dependency on external audio libraries; demonstrates pipeline
- **Fingerprint Hash Format**: String-based for clarity; production use 64-bit integers

### 2. Matching Algorithm (Java)
- **Time-Offset Voting**: Robust to partial matches and noise
- **Confidence Score**: Fractional matching to rank candidates
- **Scalability**: In-memory HashMap for demo; use RocksDB/LMDB for persistence

### 3. Multi-Language Approach
- Java: Enterprise-grade backend with Spring ecosystem
- TypeScript: Lightweight client-side audio processing
- C: Performance-critical hashing (optional, for future optimization)

## Production Enhancements

### Storage & Indexing
1. Replace in-memory HashMap with persistent key-value store:
   - RocksDB: Local, embedded, high throughput
   - LMDB: Memory-mapped, very fast lookups
   - Redis: Distributed, real-time index sharing
2. Shard fingerprint index by hash prefix for scale-out
3. Compress fingerprints using bit-packing (only 16+16+4=36 bits needed per hash)

### Audio Processing
1. Implement full FFT spectrogram (use JNI to native audio libraries)
2. Add Mel-frequency cepstral coefficients (MFCCs) for robustness
3. Implement pitch-shift invariance using pitch-aware features
4. Add live-recording support: streaming fingerprints with overlap/windowing

### Matching & Ranking
1. Implement multi-level filtering to prune candidates early
2. Add re-ranking stage using cross-attention (deep learning)
3. Confidence thresholding to reduce false positives
4. Track query-to-song time alignment for skip detection

### Machine Learning / Deep Learning
1. **Embedding-Based Matching**: Train a CNN to map audio patches → fixed-size embeddings
   - Use contrastive loss to cluster same-song embeddings
   - Query: generate embedding, use locality-sensitive hashing (LSH) for fast NN search
2. **Pitch-Invariant Features**: Data augmentation during training with pitch-shifted versions
3. **Compression Robustness**: Train on MP3/AAC compressed audio
4. **Live Recording Handling**: Add noise-robustness via adversarial examples
5. **Cross-Attention Re-Ranking**: For top-K candidates, use transformer to align query and reference

## API Endpoints

### Match Fingerprints
```
POST /api/match
Content-Type: application/json

{
  "fingerprints": [
    {"hash": "50|51|1", "time": 0},
    {"hash": "51|52|1", "time": 1},
    ...
  ]
}

Response:
{
  "results": [
    {
      "songId": 1,
      "title": "Song A (440+880Hz)",
      "artist": "Synthetic Demo",
      "bestOffset": -1,
      "votes": 1,
      "confidence": 0.0016260162601626016
    }
  ]
}
```

### Get Backend Statistics
```
GET /api/stats

Response:
{
  "totalHashes": 485,
  "totalFingerprints": 485,
  "songs": 2
}
```

## Testing & Validation

### Unit Tests
- TODO: Add JUnit tests for FingerprintService matching logic
- TODO: Add Jest tests for audioProcessor fingerprinting

### Integration Tests
1. Fingerprint a known song, query it back → should match with high confidence
2. Query a noise-corrupted snippet → should match same song with lower confidence
3. Query unindexed song → should return no results
4. Performance: 10K fingerprints from 100 songs, match in <100ms

## Future Roadmap

1. **UI Dashboard**: React/Angular frontend to upload songs and query
2. **Database Integration**: SQLite/PostgreSQL for persistent song metadata
3. **API Gateway**: Kong for rate limiting, auth, versioning
4. **Monitoring**: Prometheus/Grafana for match latency and cache hit rate
5. **Distributed Fingerprinting**: Kafka ingestion pipeline for real-time indexing
6. **Mobile SDK**: Android/iOS bridge to TS fingerprinter
7. **ML Pipeline**: TensorFlow/PyTorch for embedding-based matching

## References

- Shazam Technology: https://www.ee.columbia.edu/~dpwe/papers/Ellis07-shazam.pdf
- Audio Fingerprinting Techniques: https://musicbrainz.org/doc/Fingerprinting
- Zero-Crossing Rate for Pitch Estimation: https://en.wikipedia.org/wiki/Zero-crossing_rate
