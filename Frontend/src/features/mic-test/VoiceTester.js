// FRONTEND ONLY: no backend. Runs the microphone test in the browser: asks for the microphone only when the
// person presses "Allow microphone", shows a live level, records a short clip while they read the passage, moves
// the read-along guide while they speak, and judges the result. Nothing is uploaded or saved.
// It's a plain class (not a hook) so the timers and audio objects live outside React's render;
// useVoiceTest.js connects it to a component.

import {
    DONE_SHARE,
    DONE_SILENCE_MS,
    FRAME_MS,
    MAX_TEST_MS,
    MS_PER_WORD,
    PASSAGE_WORDS,
    barHeight,
    judge,
    liveHint,
    measure,
    roomFloor,
    voiceThreshold,
} from './voiceTest';

const BARS = 24; // bars in the level meter
const ROOM_FRAMES = 60; // the last 3 seconds tell how loud the room is
const HANGOVER_MS = 150; // short gaps between words still count as speaking
const FINISH_AFTER_MS = 800; // keep recording a moment after the last word

// The same settings the recording uses (LiveRecorder.js), so the test hears what the recording will hear.
const PROCESSING = { echoCancellation: true, noiseSuppression: true };

/**
 * permission: 'checking' | 'prompt' | 'asking' | 'granted' | 'denied' | 'nomic' | 'busy' | 'unsupported'
 * phase: 'idle' (not tested yet) | 'testing' | 'done'
 */
function initialState(deviceId) {
    return {
        permission: 'checking',
        devices: [],
        deviceId,
        levels: Array(BARS).fill(0),
        phase: 'idle',
        wordIndex: 0,
        elapsedMs: 0,
        hint: null,
        result: null,
        clip: null,
        playing: false,
        // Why the clip couldn't be played (shown under Play test audio), or null.
        playError: null,
    };
}

function errorPermission(error) {
    if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') return 'denied';
    if (error?.name === 'NotFoundError' || error?.name === 'OverconstrainedError') return 'nomic';
    if (error?.name === 'NotReadableError') return 'busy';
    return 'denied';
}

export default class VoiceTester {
    constructor(deviceId = '') {
        this.state = initialState(deviceId);
        this.listeners = new Set();
        this.alive = false;
        this.openToken = 0;
        this.playToken = 0; // bumped on every Play and Stop, so a late playback callback knows it's stale
        this.clipBlob = null;
    }

    // ---- React wiring (useSyncExternalStore) ----

    subscribe = (listener) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    getSnapshot = () => this.state;

    set(patch) {
        this.state = { ...this.state, ...patch };
        this.listeners.forEach((listener) => listener());
    }

    // ---- Lifecycle ----

    /** On mount: if the browser already allows the microphone, open it; otherwise wait for "Allow microphone". */
    connect() {
        this.alive = true;
        if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === 'undefined') {
            this.set({ permission: 'unsupported' });
            return;
        }
        this.onDeviceChange = () => this.refreshDevices();
        navigator.mediaDevices.addEventListener?.('devicechange', this.onDeviceChange);

        if (!navigator.permissions?.query) {
            this.set({ permission: 'prompt' });
            return;
        }
        navigator.permissions
            .query({ name: 'microphone' })
            .then((status) => {
                if (!this.alive) return;
                this.permissionStatus = status;
                status.onchange = () => this.permissionChanged(status.state);
                this.permissionChanged(status.state);
            })
            // Firefox can't be asked about the microphone in advance: show the button.
            .catch(() => this.alive && this.set({ permission: 'prompt' }));
    }

    /** On unmount: stop everything. */
    disconnect() {
        this.alive = false;
        this.openToken += 1;
        if (this.permissionStatus) this.permissionStatus.onchange = null;
        navigator.mediaDevices?.removeEventListener?.('devicechange', this.onDeviceChange);
        this.stopPlayback();
        this.stopRecorder();
        this.closeMicrophone();
        if (this.state.clip) URL.revokeObjectURL(this.state.clip.url);
        this.clipBlob = null;
        this.playContext?.close().catch(() => {});
        this.playContext = null;
        this.state = initialState(this.state.deviceId);
    }

    permissionChanged(state) {
        if (state === 'granted') {
            // Already opening (the browser's prompt was just answered): nothing to do.
            if (!this.stream && this.state.permission !== 'asking') this.open();
        } else if (state === 'denied') {
            this.closeMicrophone();
            this.set({ permission: 'denied', phase: this.state.phase === 'testing' ? 'idle' : this.state.phase });
        } else if (!this.stream) {
            this.set({ permission: 'prompt' });
        }
    }

    // ---- Microphone ----

    /** "Allow microphone" / "Try again": asks the browser (shows its permission prompt the first time). */
    allow = () => this.open();

    /** Picks another microphone. Not while a test is running. */
    setDevice = (deviceId) => {
        if (this.state.phase === 'testing') return;
        this.set({ deviceId });
        if (this.stream) this.open();
    };

    async open() {
        const token = ++this.openToken;
        this.closeMicrophone();
        this.set({ permission: 'asking' });
        const { deviceId } = this.state;
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                audio: deviceId ? { ...PROCESSING, deviceId: { exact: deviceId } } : PROCESSING,
            });
        } catch (error) {
            // The picked microphone is gone (unplugged): use the default one instead.
            if (deviceId && error?.name === 'OverconstrainedError') {
                this.set({ deviceId: '' });
                return this.open();
            }
            if (token === this.openToken && this.alive) this.set({ permission: errorPermission(error) });
            return undefined;
        }
        if (token !== this.openToken || !this.alive) {
            stream.getTracks().forEach((track) => track.stop());
            return undefined;
        }

        this.stream = stream;
        this.context = new AudioContext();
        this.analyser = this.context.createAnalyser();
        this.analyser.fftSize = 2048;
        this.context.createMediaStreamSource(stream).connect(this.analyser);
        this.samples = new Float32Array(this.analyser.fftSize);
        this.room = [];
        this.timer = setInterval(() => this.tick(), FRAME_MS);
        this.set({ permission: 'granted', levels: Array(BARS).fill(0) });
        this.refreshDevices();
        return undefined;
    }

    closeMicrophone() {
        clearInterval(this.timer);
        this.stream?.getTracks().forEach((track) => track.stop());
        this.context?.close().catch(() => {});
        this.stream = null;
        this.context = null;
        this.analyser = null;
    }

    async refreshDevices() {
        if (!this.stream) return;
        const all = await navigator.mediaDevices.enumerateDevices();
        if (!this.alive) return;
        const devices = all
            .filter((device) => device.kind === 'audioinput')
            .map((device, index) => ({ deviceId: device.deviceId, label: device.label || `Microphone ${index + 1}` }));
        this.set({ devices });
    }

    // ---- The test ----

    /** "Start test" / "Repeat test": records while the passage is read, then judges it. */
    startTest = () => {
        if (!this.stream || this.state.phase === 'testing') return;
        this.stopPlayback();
        if (this.state.clip) URL.revokeObjectURL(this.state.clip.url);
        this.clipBlob = null;
        this.context.resume().catch(() => {});

        this.frames = [];
        this.voicedMs = 0;
        this.lastVoiceMs = -Infinity;
        this.finishAt = null;
        this.floorDb = roomFloor(this.room);
        this.startRecorder();
        this.set({
            phase: 'testing',
            wordIndex: 0,
            elapsedMs: 0,
            result: null,
            clip: null,
            playError: null,
            hint: liveHint([], 0),
        });
    };

    /** "Finish test": stops early and judges what was recorded. */
    finishTest = () => {
        if (this.state.phase !== 'testing') return;
        const result = judge(this.frames);
        this.stopRecorder();
        this.set({ phase: 'done', hint: null, result });
    };

    tick() {
        if (!this.analyser) return;
        this.analyser.getFloatTimeDomainData(this.samples);
        const frame = measure(this.samples);
        this.room = [...this.room.slice(-(ROOM_FRAMES - 1)), frame];
        const levels = [...this.state.levels.slice(1), barHeight(frame.db)];

        if (this.state.phase !== 'testing') {
            this.set({ levels });
            return;
        }

        const elapsedMs = this.state.elapsedMs + FRAME_MS;
        this.frames.push(frame);
        // The room can only get quieter than we thought; loud speech must not raise the bar.
        this.floorDb = Math.min(this.floorDb, roomFloor(this.room));
        if (frame.db >= voiceThreshold(this.floorDb)) this.lastVoiceMs = elapsedMs;
        if (elapsedMs - this.lastVoiceMs <= HANGOVER_MS) this.voicedMs += FRAME_MS;

        const wordIndex = Math.min(PASSAGE_WORDS.length, Math.floor(this.voicedMs / MS_PER_WORD));
        if (wordIndex === PASSAGE_WORDS.length && this.finishAt === null) this.finishAt = elapsedMs + FINISH_AFTER_MS;
        // Read faster than the guide and stopped: you've finished, so don't wait for the guide.
        const pausedAfterMostWords =
            wordIndex >= DONE_SHARE * PASSAGE_WORDS.length && elapsedMs - this.lastVoiceMs >= DONE_SILENCE_MS;

        this.set({ levels, elapsedMs, wordIndex, hint: liveHint(this.frames.slice(-10), this.floorDb) });
        if (
            elapsedMs >= MAX_TEST_MS ||
            pausedAfterMostWords ||
            (this.finishAt !== null && elapsedMs >= this.finishAt)
        ) {
            this.finishTest();
        }
    }

    startRecorder() {
        if (typeof MediaRecorder === 'undefined') return;
        const chunks = [];
        const recorder = new MediaRecorder(this.stream);
        recorder.ondataavailable = (event) => {
            if (event.data?.size) chunks.push(event.data);
        };
        recorder.onstop = () => {
            if (!this.alive || recorder !== this.finishedRecorder) return;
            // Some browsers only know the format once data arrives, so fall back to the first chunk's type.
            this.clipBlob = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type || '' });
            const url = URL.createObjectURL(this.clipBlob);
            this.set({ clip: { url, seconds: Math.round(this.state.elapsedMs / 1000) } });
        };
        recorder.start();
        this.recorder = recorder;
    }

    stopRecorder() {
        const recorder = this.recorder;
        this.recorder = null;
        this.finishedRecorder = this.alive ? recorder : null;
        if (recorder?.state === 'recording') recorder.stop();
    }

    // ---- Playback ----

    /** "Play test audio" / "Stop": plays the clip, or stops it while playing. */
    togglePlayback = () => {
        if (this.state.playing) {
            this.stopPlayback();
            return;
        }
        if (!this.state.clip || this.state.phase === 'testing') return;
        if (!this.clipBlob?.size) {
            this.set({ playError: 'The test recorded no sound. Press Repeat test and try again.' });
            return;
        }
        const token = ++this.playToken;
        this.set({ playing: true, playError: null });

        // First the browser's audio player. Some browsers can't play the format their own recorder makes,
        // so if it fails, decode the clip and play it through Web Audio instead.
        const audio = new Audio(this.state.clip.url);
        audio.onended = () => this.stopPlayback();
        audio.onerror = () => {
            console.warn('Mic test: the audio player failed', audio.error?.code, audio.error?.message, this.clipBlob.type);
            this.playWithWebAudio(token);
        };
        this.audio = audio;
        audio.play().catch((error) => {
            if (error?.name === 'AbortError' || token !== this.playToken) return; // stopped on purpose
            if (error?.name === 'NotAllowedError') {
                this.playbackFailed('Your browser blocked playback. Allow sound for this site, then press Play again.');
                return;
            }
            console.warn('Mic test: play() failed', error?.name, error?.message, this.clipBlob.type);
            this.playWithWebAudio(token);
        });
    };

    async playWithWebAudio(token) {
        if (token !== this.playToken || this.source) return; // stopped, or already playing this way
        this.detachAudio();
        try {
            this.playContext ??= new AudioContext();
            await this.playContext.resume();
            const buffer = await this.playContext.decodeAudioData(await this.clipBlob.arrayBuffer());
            if (token !== this.playToken) return;
            const source = this.playContext.createBufferSource();
            source.buffer = buffer;
            source.connect(this.playContext.destination);
            source.onended = () => this.source === source && this.stopPlayback();
            this.source = source;
            source.start();
        } catch (error) {
            if (token !== this.playToken) return;
            console.warn('Mic test: Web Audio playback failed', error?.name, error?.message, this.clipBlob.type);
            this.playbackFailed('This browser couldn’t play the test. Press Repeat test and try again.');
        }
    }

    playbackFailed(message) {
        this.stopPlayback();
        if (this.alive) this.set({ playError: message });
    }

    detachAudio() {
        if (!this.audio) return;
        this.audio.onended = null;
        this.audio.onerror = null;
        this.audio.pause();
        this.audio = null;
    }

    stopPlayback() {
        this.playToken += 1;
        this.detachAudio();
        if (this.source) {
            this.source.onended = null;
            try {
                this.source.stop();
            } catch {
                // Already finished.
            }
            this.source = null;
        }
        if (this.state.playing) this.set({ playing: false });
    }
}