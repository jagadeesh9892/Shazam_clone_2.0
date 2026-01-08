/**
 * Simplified fingerprinting without full FFT (for demo)
 * In production, use a proper FFT library or native module
 */

interface Fingerprint {
  hash: string;
  time: number;
}

const SR = 22050;
const HOP_LENGTH = 512;
const FAN_VALUE = 5;

/**
 * Simple frequency-domain analysis using autocorrelation-based peak detection
 * This is a lightweight alternative to full FFT for demo purposes
 */
function detectSimplePeaks(audio: Float32Array, sampleRate: number): number[][] {
  // Divide audio into frames and compute energy peaks
  const frameSize = 2048;
  const hopLength = 512;
  const peaks: number[][] = [];

  for (let t = 0; t + frameSize <= audio.length; t += hopLength) {
    const frame: number[] = [];
    for (let i = 0; i < frameSize; i++) {
      frame.push(audio[t + i]);
    }

    // Detect peak energy and estimate dominant frequency
    let energy = 0;
    for (const s of frame) {
      energy += s * s;
    }

    // Simple zero-crossing rate as pseudo-frequency estimate
    let zcr = 0;
    for (let i = 1; i < frame.length; i++) {
      if ((frame[i] > 0) !== (frame[i - 1] > 0)) {
        zcr++;
      }
    }
    const freq = Math.min(zcr, 1023); // Normalize to 0-1023 bin range

    if (energy > 1e-6) {
      peaks.push([freq, Math.sqrt(energy)]);
    }
  }

  return peaks;
}

/**
 * Generate fingerprints from simple peaks
 */
function generateFingerprints(peaksData: number[][], fanValue: number = FAN_VALUE): Fingerprint[] {
  const fingerprints: Fingerprint[] = [];

  for (let i = 0; i < peaksData.length; i++) {
    const [f1, _] = peaksData[i];
    for (let j = 1; j <= fanValue && i + j < peaksData.length; j++) {
      const [f2, __] = peaksData[i + j];
      const dt = j; // Time delta is frame offset

      if (dt < 1 || dt > 10) continue;

      const hash = `${Math.floor(f1)}|${Math.floor(f2)}|${dt}`;
      fingerprints.push({
        hash,
        time: i,
      });
    }
  }

  return fingerprints;
}

/**
 * Preprocess audio: normalize amplitude using RMS
 */
function preprocessAudio(audio: Float32Array): Float32Array {
  // Compute RMS
  let sum = 0;
  for (let i = 0; i < audio.length; i++) {
    sum += audio[i] * audio[i];
  }
  const rms = Math.sqrt(sum / audio.length);

  // Normalize to target level
  const targetLevel = 0.1;
  const scale = rms > 0 ? targetLevel / rms : 1.0;

  const normalized = new Float32Array(audio.length);
  for (let i = 0; i < audio.length; i++) {
    normalized[i] = audio[i] * scale;
  }

  return normalized;
}

/**
 * Full pipeline: audio -> fingerprints (simplified version)
 */
export function processAudio(audio: Float32Array): Fingerprint[] {
  // Preprocess
  const processed = preprocessAudio(audio);

  // Detect simple peaks (lightweight, no full FFT)
  const peaks = detectSimplePeaks(processed, SR);

  // Generate fingerprints
  const fingerprints = generateFingerprints(peaks, FAN_VALUE);

  return fingerprints;
}
