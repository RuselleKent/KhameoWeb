// FRONTEND ONLY: no backend. The read-aloud passage and the maths that judges a microphone test from what the
// browser measured. Nothing here is uploaded.

/** Read aloud during the test. Three sentences, so there's enough speech to judge volume and background noise. */
export const PASSAGE =
    'I’m ready to present with confidence. Today I’ll share one main idea, back it up with a clear example, ' +
    'and finish with a strong closing. Thank you for listening.';

export const PASSAGE_WORDS = PASSAGE.split(' ');

export const FRAME_MS = 50; // one measurement every 50 ms
export const MAX_TEST_MS = 30_000; // the test stops itself after 30 seconds
export const MS_PER_WORD = 340; // voiced time per word: the read-along guide moves at about 160 words a minute
export const DONE_SHARE = 0.6; // past 60% of the passage, a pause means you've finished reading
export const DONE_SILENCE_MS = 2000; // …if it lasts 2 seconds

const SILENCE_DB = -90; // what a frame of digital silence counts as
const MIN_VOICE_DB = -50; // anything quieter is never counted as speech
const VOICE_ABOVE_FLOOR_DB = 12; // speech is at least this much louder than the room
const TOO_QUIET_DB = -38; // typical speech below this is hard to transcribe
const TOO_LOUD_DB = -6; // typical speech above this is close to distorting
const CLIPPED_SAMPLE = 0.98; // a sample this close to full scale is distorted
const CLIPPED_SHARE = 0.02; // more than 2% distorted frames is too loud
const NOISY_DB = 12; // speech less than 12 dB above the room: words get lost
const SOME_NOISE_DB = 20; // 12–20 dB: usable, but a quieter room helps
const ENOUGH_SPEECH_S = 3; // need at least 3 seconds of speech to judge

/** Root-mean-square of a block of samples, in dB below full scale (0 is the loudest possible). */
export function measure(samples) {
    let sum = 0;
    let peak = 0;
    for (const value of samples) {
        sum += value * value;
        peak = Math.max(peak, Math.abs(value));
    }
    const rms = Math.sqrt(sum / samples.length);
    return { db: rms > 0 ? Math.max(SILENCE_DB, 20 * Math.log10(rms)) : SILENCE_DB, peak };
}

/** -60 dB → 0, 0 dB → 1. How tall a meter bar is. */
export function barHeight(db) {
    return Math.min(1, Math.max(0, (db + 60) / 60));
}

/** The loudness that counts as speech in a room whose quietest moment is `floorDb`. */
export function voiceThreshold(floorDb) {
    return Math.max(MIN_VOICE_DB, floorDb + VOICE_ABOVE_FLOOR_DB);
}

function percentile(values, share) {
    if (!values.length) return SILENCE_DB;
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];
}

/** How loud the room is when nobody speaks: the quietest tenth of the recent frames. */
export function roomFloor(frames) {
    return percentile(
        frames.map((frame) => frame.db),
        0.1,
    );
}

/** What to tell the speaker right now, from the last half-second of frames. */
export function liveHint(recent, floorDb) {
    const voiced = recent.filter((frame) => frame.db >= voiceThreshold(floorDb));
    if (!voiced.length) return { tone: 'neutral', text: 'Listening… start reading the passage.' };
    if (voiced.some((frame) => frame.peak >= CLIPPED_SAMPLE)) {
        return { tone: 'warning', text: 'Too loud. Move back a little.' };
    }
    const level = Math.max(...voiced.map((frame) => frame.db));
    if (level < TOO_QUIET_DB) return { tone: 'warning', text: 'A bit quiet. Move closer or speak up.' };
    return { tone: 'success', text: 'Good level. Keep reading.' };
}

/**
 * Judges the whole test from its frames ({ db, peak } every FRAME_MS).
 * Returns { verdict: 'good' | 'okay' | 'retry', checks: [{ id, label, state: 'pass' | 'warn' | 'fail', detail }] }.
 * 'retry' means the recording would likely fail (no speech, too quiet, or distorting), so the session can't start
 * until the test is redone. Background noise only warns: a noisy room still records.
 */
export function judge(frames) {
    const levels = frames.map((frame) => frame.db);
    const floorDb = percentile(levels, 0.1);
    const voiced = frames.filter((frame) => frame.db >= voiceThreshold(floorDb));
    const speechSeconds = (voiced.length * FRAME_MS) / 1000;
    const speechDb = percentile(
        voiced.map((frame) => frame.db),
        0.5,
    );
    const clippedShare = voiced.length
        ? voiced.filter((frame) => frame.peak >= CLIPPED_SAMPLE).length / voiced.length
        : 0;
    const gapDb = speechDb - floorDb;

    const heard =
        speechSeconds >= ENOUGH_SPEECH_S
            ? { state: 'pass', detail: `${speechSeconds.toFixed(1)} s of speech recorded.` }
            : { state: 'fail', detail: 'We barely heard you. Read the whole passage out loud.' };

    let volume;
    if (!voiced.length) volume = { state: 'fail', detail: 'No speech to measure.' };
    else if (clippedShare > CLIPPED_SHARE || speechDb > TOO_LOUD_DB) {
        volume = { state: 'fail', detail: 'Your voice is distorting. Move back from the microphone.' };
    } else if (speechDb < TOO_QUIET_DB) {
        volume = { state: 'fail', detail: 'Too quiet to transcribe well. Move closer or speak up.' };
    } else volume = { state: 'pass', detail: 'Loud and clear without distorting.' };

    let noise;
    if (!voiced.length) noise = { state: 'fail', detail: 'No speech to compare with the room.' };
    else if (gapDb < NOISY_DB) noise = { state: 'warn', detail: 'It’s noisy around you. Some words may be missed.' };
    else if (gapDb < SOME_NOISE_DB) noise = { state: 'warn', detail: 'Some background noise. A quieter spot helps.' };
    else noise = { state: 'pass', detail: 'Your voice stands out clearly from the room.' };

    const checks = [
        { id: 'heard', label: 'We heard you speak', ...heard },
        { id: 'volume', label: 'Voice level', ...volume },
        { id: 'noise', label: 'Background noise', ...noise },
    ];
    const states = checks.map((check) => check.state);
    const verdict = states.includes('fail') ? 'retry' : states.includes('warn') ? 'okay' : 'good';
    return { verdict, checks };
}