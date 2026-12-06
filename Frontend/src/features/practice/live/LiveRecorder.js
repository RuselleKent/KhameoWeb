// FRONTEND ONLY: Laravel isn't connected yet (live.api.js uses the Brain's dev ticket while USE_MOCK is true).
// One recording of a Solo Practice session: microphone → 16 kHz PCM → the Brain over a WebSocket, with live words
// coming back. Messages and error codes are in docs/api-brain.md. Used through useLiveRecording.js.
// - Recording always wins: while the connection is down, audio waits here (up to a minute) and is sent on reconnect;
//   if live transcription is down, the Brain keeps recording and the room says so.
// - Pause stops sending audio (the timer stops too); Stop settles the last words and saves.
// - The first 30 seconds stay in the browser for the "Recording saved" preview. Nothing else is kept here.

import { renewTicket, startRun } from './live.api';
import { BYTES_PER_MS, startCapture } from './pcmCapture';
import { addFinal, breakParagraph, emptyTranscript } from './transcript';
import { pcmToWavUrl } from './wav';

const LEVELS = 24; // bars in the "Mic on" meter
const PREVIEW_BYTES = 30 * 1000 * BYTES_PER_MS; // 30 seconds
const WAITING_BYTES = 60 * 1000 * BYTES_PER_MS; // audio kept while reconnecting (1 minute)
const RECONNECT_WAITS = [1000, 2000, 4000, 8000, 8000, 8000]; // then give up
const SAVE_TIMEOUT_MS = 30000;

const FRIENDLY = {
    mic_blocked: 'Allow microphone access for this site, then try again.',
    no_brain: 'We couldn’t reach the recording service. Check that it’s running, then try again.',
    replaced: 'This recording was opened in another tab or window, so it stopped here.',
    connection_lost: 'We lost the connection and couldn’t get it back. What reached us so far is saved.',
    save_timeout: 'Saving is taking too long. Your recording reached us; check Solo Practice in a moment.',
    transcriber_unavailable: 'The recording service isn’t set up for live transcription.',
};

/**
 * What the room shows. status: 'idle' | 'starting' | 'recording' | 'paused' | 'reconnecting' | 'saving' | 'saved' |
 * 'failed'. elapsedMs counts recorded audio (pauses excluded). transcription: live words available (null before
 * the first connection). preview: { url, seconds } once saved.
 */
function initialSnapshot() {
    return {
        status: 'idle',
        runId: null,
        elapsedMs: 0,
        levels: Array(LEVELS).fill(0),
        transcription: null,
        transcript: emptyTranscript(),
        interim: '',
        error: null,
        preview: null,
    };
}

/** The picked microphone, or the default one if it's gone (unplugged since the microphone test). */
async function openMicrophone(deviceId) {
    const audio = { echoCancellation: true, noiseSuppression: true };
    if (deviceId) {
        try {
            return await navigator.mediaDevices.getUserMedia({ audio: { ...audio, deviceId: { exact: deviceId } } });
        } catch {
            // fall back to the default microphone
        }
    }
    return navigator.mediaDevices.getUserMedia({ audio });
}

export default class LiveRecorder {
    constructor(sessionId) {
        this.sessionId = sessionId;
        this.snapshot = initialSnapshot();
        this.listener = null;
        this.run = null;
        this.socket = null;
        this.ready = false;
        this.capture = null;
        this.stream = null;
        this.paused = false;
        this.stopping = false;
        this.waiting = []; // audio not sent yet
        this.waitingBytes = 0;
        this.marks = []; // markers not sent yet
        this.preview = [];
        this.previewBytes = 0;
        this.bytes = 0;
        this.attempt = 0;
        this.timers = new Set();
    }

    /** The hook listens here; every change produces a new snapshot. */
    listen(listener) {
        this.listener = listener;
    }

    // ---- What the room calls ----

    async start(deviceId) {
        if (!['idle', 'failed'].includes(this.snapshot.status)) return;
        this.update({ status: 'starting', error: null });
        try {
            this.stream = await openMicrophone(deviceId);
        } catch {
            this.fail('mic_blocked');
            return;
        }
        try {
            this.run = await startRun(this.sessionId);
        } catch {
            this.fail('no_brain');
            return;
        }
        try {
            this.capture = await startCapture(this.stream, (chunk, level) => this.onChunk(chunk, level));
        } catch {
            this.fail('mic_blocked', 'This browser couldn’t start recording. Try Chrome, Edge or Safari.');
            return;
        }
        this.connect();
    }

    pause() {
        if (this.paused || !['recording', 'reconnecting'].includes(this.snapshot.status)) return;
        this.paused = true;
        this.send({ type: 'pause' });
        this.update({ status: 'paused', interim: '', transcript: breakParagraph(this.snapshot.transcript) });
    }

    resume() {
        if (!this.paused) return;
        this.paused = false;
        this.send({ type: 'resume' });
        this.update({ status: this.ready ? 'recording' : 'reconnecting' });
    }

    stop() {
        if (this.stopping || ['idle', 'saved', 'failed'].includes(this.snapshot.status)) return;
        this.stopping = true;
        this.paused = false;
        this.capture?.stop();
        this.capture = null;
        this.flush();
        this.send({ type: 'stop' });
        this.update({ status: 'saving', interim: '' });
        this.later(() => this.snapshot.status === 'saving' && this.fail('save_timeout'), SAVE_TIMEOUT_MS);
    }

    /** The speaker moved to another section (0-based), slide or question; scoring uses these. */
    mark(section, item = null, label = '') {
        const message = { type: 'mark', section, item, label };
        if (!this.send(message)) this.marks.push(message);
    }

    /** Leaving the page: stop the mic and close the connection (the Brain keeps what it has). */
    destroy() {
        this.release();
        if (this.socket) {
            this.socket.onclose = null;
            this.socket.close();
            this.socket = null;
        }
    }

    // ---- Audio ----

    onChunk(chunk, level) {
        const levels = [...this.snapshot.levels.slice(1), this.paused ? 0 : level];
        if (this.paused || this.stopping) {
            this.update({ levels });
            return;
        }
        this.bytes += chunk.byteLength;
        if (this.previewBytes < PREVIEW_BYTES) {
            this.preview.push(chunk);
            this.previewBytes += chunk.byteLength;
        }
        if (this.waiting.length || !this.send(chunk)) {
            this.waiting.push(chunk);
            this.waitingBytes += chunk.byteLength;
            while (this.waitingBytes > WAITING_BYTES) this.waitingBytes -= this.waiting.shift().byteLength;
        }
        this.update({ levels, elapsedMs: this.bytes / BYTES_PER_MS });
    }

    send(message) {
        if (!this.ready || this.socket?.readyState !== WebSocket.OPEN) return false;
        this.socket.send(message instanceof ArrayBuffer ? message : JSON.stringify(message));
        return true;
    }

    flush() {
        while (this.waiting.length && this.send(this.waiting[0])) {
            this.waitingBytes -= this.waiting.shift().byteLength;
        }
        while (this.marks.length && this.send(this.marks[0])) this.marks.shift();
    }

    // ---- The connection ----

    connect() {
        this.ready = false;
        const socket = new WebSocket(`${this.run.brain_url}?ticket=${encodeURIComponent(this.run.ticket)}`);
        socket.binaryType = 'arraybuffer';
        socket.onmessage = (event) => this.onMessage(JSON.parse(event.data));
        socket.onclose = () => {
            this.ready = false;
            if (this.socket === socket && !['saved', 'failed', 'idle'].includes(this.snapshot.status)) this.reconnect();
        };
        this.socket = socket;
    }

    reconnect() {
        if (this.attempt >= RECONNECT_WAITS.length) {
            this.fail('connection_lost');
            return;
        }
        this.update({ status: this.stopping ? 'saving' : 'reconnecting' });
        this.later(async () => {
            this.attempt += 1;
            try {
                this.run = await renewTicket(this.run.run_id);
                this.connect();
            } catch {
                this.reconnect();
            }
        }, RECONNECT_WAITS[this.attempt]);
    }

    onMessage(message) {
        switch (message.type) {
            case 'ready':
                this.ready = true;
                this.attempt = 0;
                if (this.paused) this.send({ type: 'pause' });
                this.flush();
                if (this.stopping) this.send({ type: 'stop' });
                this.update({
                    status: this.stopping ? 'saving' : this.paused ? 'paused' : 'recording',
                    runId: message.run_id,
                    transcription: message.transcription,
                });
                break;
            case 'interim':
                this.update({ interim: message.text });
                break;
            case 'final':
                this.update({ transcript: addFinal(this.snapshot.transcript, message), interim: '' });
                break;
            case 'transcription':
                this.update({ transcription: message.available });
                break;
            case 'stopped':
                this.saved(message.recorded_ms);
                break;
            case 'error':
                this.onError(message);
                break;
            default:
                break;
        }
    }

    onError({ code, message }) {
        if (code === 'finished') {
            this.saved();
        } else if (code === 'bad_ticket') {
            this.ready = false; // the close that follows reconnects with a new ticket
        } else if (code === 'too_long') {
            this.stopping = true; // the time limit was reached; "stopped" follows
        } else {
            this.fail(code, FRIENDLY[code] ? undefined : message);
        }
    }

    // ---- Endings ----

    saved(recordedMs) {
        this.release();
        const url = this.preview.length ? pcmToWavUrl(this.preview) : null;
        this.update({
            status: 'saved',
            interim: '',
            elapsedMs: recordedMs ?? this.bytes / BYTES_PER_MS,
            preview: url ? { url, seconds: Math.round(this.previewBytes / BYTES_PER_MS / 1000) } : null,
        });
    }

    fail(code, message) {
        this.release();
        if (this.socket) {
            this.socket.onclose = null;
            this.socket.close();
        }
        this.update({
            status: 'failed',
            error: { code, message: message ?? FRIENDLY[code] ?? 'Something went wrong.' },
        });
    }

    release() {
        this.capture?.stop();
        this.capture = null;
        this.stream?.getTracks().forEach((track) => track.stop());
        this.stream = null;
        this.timers.forEach(clearTimeout);
        this.timers.clear();
    }

    later(callback, ms) {
        const timer = setTimeout(() => {
            this.timers.delete(timer);
            callback();
        }, ms);
        this.timers.add(timer);
    }

    update(changes) {
        this.snapshot = { ...this.snapshot, ...changes };
        this.listener?.(this.snapshot);
    }
}