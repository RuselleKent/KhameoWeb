// FRONTEND ONLY: turns raw 16 kHz PCM chunks into a WAV file in memory, for the "Preview the first
// 30 seconds" player after recording. Nothing is downloaded or uploaded.

import { SAMPLE_RATE } from './pcmCapture';

/** [ArrayBuffer] → a blob: URL of a playable WAV. Revoke it with URL.revokeObjectURL when done. */
export function pcmToWavUrl(chunks) {
    const length = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
    const header = new DataView(new ArrayBuffer(44));
    const text = (offset, value) =>
        [...value].forEach((char, index) => header.setUint8(offset + index, char.charCodeAt(0)));
    text(0, 'RIFF');
    header.setUint32(4, 36 + length, true);
    text(8, 'WAVE');
    text(12, 'fmt ');
    header.setUint32(16, 16, true); // format chunk size
    header.setUint16(20, 1, true); // PCM
    header.setUint16(22, 1, true); // mono
    header.setUint32(24, SAMPLE_RATE, true);
    header.setUint32(28, SAMPLE_RATE * 2, true); // bytes per second
    header.setUint16(32, 2, true); // bytes per sample
    header.setUint16(34, 16, true); // bits per sample
    text(36, 'data');
    header.setUint32(40, length, true);
    return URL.createObjectURL(new Blob([header, ...chunks], { type: 'audio/wav' }));
}