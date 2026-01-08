import fetch from 'node-fetch';
import { processAudio } from './audioProcessor.js';
// Decode WAV file to Float32Array (simple PCM reader)
function decodeWav(buffer) {
    // Simple WAV parser: skip header and read PCM samples as 16-bit signed integers
    const offset = 44; // Typical WAV header size
    const samples = new Float32Array((buffer.length - offset) / 2);
    for (let i = 0; i < samples.length; i++) {
        const index = offset + i * 2;
        const int16 = buffer.readInt16LE(index);
        samples[i] = int16 / 32768.0; // Normalize to [-1, 1]
    }
    return samples;
}
// Generate synthetic sine wave audio for demo
function generateSyntheticAudio(frequencies, durationSec, sampleRate) {
    const totalSamples = durationSec * sampleRate;
    const audio = new Float32Array(totalSamples);
    for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        let sample = 0;
        for (const freq of frequencies) {
            sample += 0.5 * Math.sin(2 * Math.PI * freq * t);
        }
        audio[i] = sample / frequencies.length; // Normalize
    }
    // Apply Hann window
    for (let i = 0; i < totalSamples; i++) {
        audio[i] *= 0.5 * (1 - Math.cos((2 * Math.PI * i) / (totalSamples - 1)));
    }
    return audio;
}
async function main() {
    try {
        // Generate synthetic audio for demo (since we may not have a WAV file)
        console.log('Generating synthetic audio (440 Hz + 880 Hz tone)...');
        const audioSample = generateSyntheticAudio([440, 880], 3, 22050);
        // Process audio to generate fingerprints
        console.log('Processing audio and generating fingerprints...');
        const fingerprints = processAudio(audioSample);
        console.log(`Generated ${fingerprints.length} fingerprints`);
        if (fingerprints.length === 0) {
            console.warn('No fingerprints generated. Sending empty query...');
        }
        // Send to Java backend
        console.log('Sending fingerprints to Java backend at http://localhost:8080/api/match...');
        const res = await fetch('http://localhost:8080/api/match', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fingerprints),
        });
        if (!res.ok) {
            console.error(`HTTP error: ${res.status}`);
            process.exit(1);
        }
        const data = await res.json();
        console.log('Match results:', JSON.stringify(data, null, 2));
    }
    catch (e) {
        console.error('Error:', e);
        process.exit(1);
    }
}
main();
