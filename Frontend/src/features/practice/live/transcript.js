// FRONTEND ONLY: groups the live transcript into paragraphs (no backend calls). The Brain sends settled lines one
// by one; reading them as paragraphs takes far fewer rows. A new paragraph starts after a sentence once the current
// one has PARAGRAPH_WORDS words, after MAX_WORDS words in any case, after a long gap, or after a pause.

const PARAGRAPH_WORDS = 40;
const MAX_WORDS = 80;
const GAP_MS = 20000;

/** { paragraphs: [{ id, at_ms, text, words }], breakNext } */
export function emptyTranscript() {
    return { paragraphs: [], breakNext: false };
}

/** Adds one settled line ({ text, at_ms }) from the Brain. */
export function addFinal(transcript, { text, at_ms: atMs }) {
    const words = text.split(/\s+/).filter(Boolean).length;
    const last = transcript.paragraphs.at(-1);
    const startNew =
        !last ||
        transcript.breakNext ||
        last.words + words > MAX_WORDS ||
        (last.words >= PARAGRAPH_WORDS && /[.?!]$/.test(last.text)) ||
        atMs - last.last_ms > GAP_MS;

    if (startNew) {
        const paragraph = { id: `p-${transcript.paragraphs.length + 1}`, at_ms: atMs, last_ms: atMs, text, words };
        return { paragraphs: [...transcript.paragraphs, paragraph], breakNext: false };
    }
    const updated = { ...last, text: `${last.text} ${text}`, words: last.words + words, last_ms: atMs };
    return { paragraphs: [...transcript.paragraphs.slice(0, -1), updated], breakNext: false };
}

/** The next settled line starts a new paragraph (after a pause). */
export function breakParagraph(transcript) {
    return { ...transcript, breakNext: true };
}   