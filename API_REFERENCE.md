API REFERENCE & EXAMPLES
========================

## Base URL
```
http://localhost:8080
```

## Endpoints

### 1. Match Fingerprints
**POST** `/api/match`

Send an array of audio fingerprints and get ranked matching songs.

#### Request
```json
{
  "fingerprints": [
    {
      "hash": "50|51|1",
      "time": 0
    },
    {
      "hash": "51|52|1",
      "time": 1
    },
    {
      "hash": "75|90|5",
      "time": 5
    }
  ]
}
```

#### Response (200 OK)
```json
[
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

#### Response Fields
- `songId`: Unique song identifier
- `title`: Song title
- `artist`: Artist name
- `bestOffset`: Time offset (in frames) between query and matched song
- `votes`: Number of matching fingerprints
- `confidence`: Match confidence (votes / total query fingerprints)

#### Example (cURL)
```bash
curl -X POST http://localhost:8080/api/match \
  -H "Content-Type: application/json" \
  -d '[{"hash":"50|51|1","time":0},{"hash":"51|52|1","time":1}]'
```

#### Example (JavaScript/TypeScript)
```typescript
const fingerprints = [
  { hash: "50|51|1", time: 0 },
  { hash: "51|52|1", time: 1 }
];

const response = await fetch('http://localhost:8080/api/match', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(fingerprints)
});

const results = await response.json();
console.log('Match results:', results);
```

### 2. Get Backend Statistics
**GET** `/api/stats`

Retrieve statistics about the fingerprint database index.

#### Response (200 OK)
```json
{
  "songs": 2,
  "totalHashes": 1000,
  "totalFingerprints": 1485
}
```

#### Response Fields
- `songs`: Total number of indexed songs
- `totalHashes`: Number of unique fingerprint hashes
- `totalFingerprints`: Total fingerprints in index (includes duplicates across songs)

#### Example (cURL)
```bash
curl http://localhost:8080/api/stats | jq .
```

#### Example (JavaScript/TypeScript)
```typescript
const response = await fetch('http://localhost:8080/api/stats');
const stats = await response.json();
console.log(`Index size: ${stats.totalHashes} hashes, ${stats.totalFingerprints} fingerprints`);
```

## Fingerprint Format

Fingerprints are tuples of (frequency1, frequency2, delta_time) encoded as strings:

```
<freq1>|<freq2>|<delta_time>
```

### Example Fingerprints
```
50|51|1      # First freq=50, second freq=51, time delta=1 frame
75|90|5      # First freq=75, second freq=90, time delta=5 frames
200|250|3    # First freq=200, second freq=250, time delta=3 frames
```

### Frequency Range
- 0-1023: Normalized frequency bins (estimated via zero-crossing rate)
- In production, use 0-8191 for full audio spectrum (FFT bins)

### Time Delta
- 1-10: Frame offset between two peaks (1 frame ≈ 23ms at 22050 Hz, 512 sample hop)
- Must be in range [MIN_DT, MAX_DT]

### Hash Key Generation (Pseudocode)
```
hash = f"{freq1}|{freq2}|{delta_time}"
```

## Confidence Scoring

The confidence score indicates how well the query matched the found song:

```
confidence = (matching_hashes) / (total_query_hashes)
```

### Interpretation
- `confidence > 0.1` (10%): Strong match
- `0.01 < confidence < 0.1`: Weak/partial match
- `confidence < 0.01`: Very weak match (consider as false positive)

### Example
- Query has 615 fingerprints
- 1 fingerprint matches Song A
- Confidence = 1 / 615 ≈ 0.0016 (0.16%)

## Pagination & Filtering (Future Enhancements)

### Top-K Results
The `/api/match` endpoint automatically returns top-5 results by confidence. To customize:

**POST** `/api/match?top_k=10`

Returns up to 10 top results.

### Minimum Confidence Threshold
**POST** `/api/match?min_confidence=0.05`

Returns only matches with confidence ≥ 5%.

## Error Handling

### 400 Bad Request
```json
{
  "error": "Invalid fingerprints format",
  "message": "Expected array of {hash: string, time: number}"
}
```

### 500 Internal Server Error
```json
{
  "error": "Backend error",
  "message": "Failed to process match request"
}
```

### Example Error Handling (TypeScript)
```typescript
const response = await fetch('http://localhost:8080/api/match', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(fingerprints)
});

if (!response.ok) {
  const error = await response.json();
  console.error('Match error:', error.message);
} else {
  const results = await response.json();
  results.forEach(r => {
    console.log(`Match: ${r.title} (confidence: ${(r.confidence * 100).toFixed(2)}%)`);
  });
}
```

## Rate Limiting (Future Enhancement)

For production deployment, add rate limiting:

```bash
# 100 requests per minute per IP
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1641234567
```

## Batch Operations (Future Enhancement)

Match multiple queries in parallel:

**POST** `/api/match/batch`

```json
{
  "queries": [
    {
      "query_id": "audio_1.wav",
      "fingerprints": [{"hash":"50|51|1","time":0}, ...]
    },
    {
      "query_id": "audio_2.wav",
      "fingerprints": [{"hash":"60|62|2","time":0}, ...]
    }
  ]
}
```

Response:
```json
[
  {
    "query_id": "audio_1.wav",
    "results": [...]
  },
  {
    "query_id": "audio_2.wav",
    "results": [...]
  }
]
```

## Testing Endpoints

### Test Match (with sample fingerprints)
```bash
curl -X POST http://localhost:8080/api/match \
  -H "Content-Type: application/json" \
  -d '[
    {"hash":"50|51|1","time":0},
    {"hash":"51|52|1","time":1},
    {"hash":"52|53|1","time":2}
  ]'
```

### Test Stats
```bash
curl http://localhost:8080/api/stats
```

### Monitor Matching Performance
```bash
time curl -X POST http://localhost:8080/api/match \
  -H "Content-Type: application/json" \
  -d '[{"hash":"50|51|1","time":0}]'
```

Expected: <100ms for typical queries against 1M+ fingerprints
