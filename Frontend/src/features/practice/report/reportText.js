// FRONTEND ONLY: wording for the screens after recording (no backend calls). The API sends codes; the words live here.

import { Globe, Mic, RefreshCw, Timer, Volume2 } from 'lucide-react';

/** Short delivery names, as in "Thesis defense run-through · 14:32 · Guided · Visual". */
export const MODE_SHORT = {
    visual: 'Guided · Visual',
    memorized: 'Guided · Memorized',
    question: 'Spontaneous · Practice question',
};

/** The three evaluation steps (Evaluation.step). */
export const STEPS = [
    { id: 'upload', label: 'Recording uploaded', active: 'Uploading recording', detail: null },
    { id: 'transcribe', label: 'Transcribing', active: 'Transcribing', detail: 'English and Filipino' },
    { id: 'score', label: 'Scoring on four pillars', active: 'Scoring', detail: 'Content, Delivery, Structure, Engagement' },
];

/** Why an evaluation failed (Evaluation.failure.code) and what to try. */
export const FAILURES = {
    too_quiet: {
        reason: 'The audio was too quiet to transcribe.',
        tips: [
            { icon: Mic, title: 'Speak closer to the mic', detail: 'About an arm’s length works best' },
            { icon: Globe, title: 'Check your connection', detail: 'Evaluation needs internet' },
        ],
    },
    no_speech: {
        reason: 'We couldn’t hear any speech in the recording.',
        tips: [
            { icon: Mic, title: 'Check the right microphone is picked', detail: 'Run the microphone test again' },
            { icon: Volume2, title: 'Speak up from the start', detail: 'Silence alone can’t be scored' },
        ],
    },
    too_short: {
        reason: 'The recording was too short to score.',
        tips: [
            { icon: Timer, title: 'Speak for at least 30 seconds', detail: 'Scoring needs a few full sentences' },
            { icon: Mic, title: 'Record again', detail: 'Your setup is kept' },
        ],
    },
    connection: {
        reason: 'The connection dropped while it was being evaluated.',
        tips: [
            { icon: Globe, title: 'Check your connection', detail: 'Evaluation needs internet' },
            { icon: RefreshCw, title: 'Retry in a moment', detail: 'Your recording is still saved' },
        ],
    },
    service: {
        reason: 'Our evaluation service had a problem.',
        tips: [
            { icon: RefreshCw, title: 'Retry in a moment', detail: 'It usually works on the next try' },
            { icon: Globe, title: 'Check your connection', detail: 'Evaluation needs internet' },
        ],
    },
};

/** Report.band */
export const BANDS = {
    strong: 'Strong',
    developing: 'Developing well',
    needs_work: 'Needs work',
};

/** 125000 → "2:05" */
export function clock(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = String(total % 60).padStart(2, '0');
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}

/** 125000 → "02:05" (timestamps in transcripts and notes). */
export function stamp(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

const dayMonth = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const timeOfDay = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

/** "Today · 3:20 PM", or "Oct 26, 2026". */
export function when(value) {
    const date = new Date(value);
    const today = new Date().toDateString() === date.toDateString();
    return today ? `Today · ${timeOfDay.format(date)}` : dayMonth.format(date);
}

/** "2:05 of 2:00" with how it compares: 'over' | 'under' | 'on'. A 10% margin counts as on plan. */
export function versusPlan(usedMs, planMs) {
    const ratio = usedMs / Math.max(1, planMs);
    return { text: `${clock(usedMs)} of ${clock(planMs)}`, state: ratio > 1.02 ? 'over' : ratio < 0.85 ? 'under' : 'on' };
}

/** The word for each part: "section" or "question". */
export function partWord(mode, { plural = false, capital = false } = {}) {
    const word = mode === 'question' ? 'question' : 'section';
    const full = plural ? `${word}s` : word;
    return capital ? full[0].toUpperCase() + full.slice(1) : full;
}
