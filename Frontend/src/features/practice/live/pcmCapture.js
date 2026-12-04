// FRONTEND ONLY: captures the microphone in the browser for the live session. The audio worklet takes the
// microphone at its own rate (often 44.1 or 48 kHz), averages it down to 16 kHz mono 16-bit PCM itself
// (browsers differ in recording at 16 kHz directly), and hands over 100 ms chunks: what the Brain expects.

export const SAMPLE_RATE = 16000;
export const BYTES_PER_MS = (SAMPLE_RATE * 2) / 1000; // 32 bytes of audio per millisecond

const CHUNK_SAMPLES = 1600; // 100 ms

const WORKLET = `
class Pcm16 extends AudioWorkletProcessor {
    constructor() {
        super();
        this.step = sampleRate / ${SAMPLE_RATE};
        this.sum = 0; this.count = 0; this.position = 0;
        this.buffer = new Int16Array(${CHUNK_SAMPLES}); this.length = 0;
    }
    process(inputs) {
        const channel = inputs[0][0];
        if (!channel) return true;
        for (let i = 0; i < channel.length; i++) {
            this.sum += channel[i]; this.count++; this.position++;
            if (this.position < this.step) continue;
            this.position -= this.step;
            const sample = Math.max(-1, Math.min(1, this.sum / this.count));
            this.sum = 0; this.count = 0;
            this.buffer[this.length++] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
            if (this.length === this.buffer.length) {
                this.port.postMessage(this.buffer.buffer.slice(0));
                this.length = 0;
            }
        }
        return true;
    }
}
registerProcessor('khameo-pcm16', Pcm16);`;

/**
 * const capture = await startCapture(stream, (chunk, level) => …);
 * chunk: ArrayBuffer of 100 ms PCM · level: loudness 0–1 for a meter. capture.stop() ends it.
 */
export async function startCapture(stream, onChunk) {
    const context = new AudioContext();
    const moduleUrl = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    try {
        await context.audioWorklet.addModule(moduleUrl);
    } finally {
        URL.revokeObjectURL(moduleUrl);
    }
    const source = context.createMediaStreamSource(stream);
    const worklet = new AudioWorkletNode(context, 'khameo-pcm16');
    worklet.port.onmessage = (event) => onChunk(event.data, loudness(event.data));
    source.connect(worklet);

    return {
        stop() {
            worklet.port.onmessage = null;
            source.disconnect();
            context.close();
        },
    };
}

/** Root mean square of a chunk, scaled to 0–1 the same way as the microphone test meter. */
function loudness(buffer) {
    const samples = new Int16Array(buffer);
    let sum = 0;
    for (const sample of samples) sum += sample * sample;
    return Math.min(1, (Math.sqrt(sum / samples.length) / 32768) * 4);
}