TypeScript client
=================

This client generates audio fingerprints from synthetic audio (or WAV files) and sends them to the Java backend.

Features:
- Audio preprocessing (RMS normalization)
- Spectrogram computation using FFT
- Peak detection (local maxima)
- Fingerprint generation (frequency pair + time delta)

Install and run:

```bash
cd ts-client
npm install
npm run build
npm start
```

The client generates a synthetic 3-second tone at 440 Hz + 880 Hz, computes fingerprints, and POSTs them to `http://localhost:8080/api/match`.

Make sure the Java backend is running on port 8080 before running the client.

