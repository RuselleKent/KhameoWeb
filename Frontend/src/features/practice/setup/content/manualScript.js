// FRONTEND ONLY: no backend. A script typed or pasted on the upload screen, split into sections in the
// browser with the same simple rules the Brain uses when its AI is down: at short heading lines, otherwise
// into parts of about a minute each. The words are kept exactly; the person adjusts sections by hand.

import { countWords, newSectionId, paragraphsOf } from './sectionEdits';

const WORDS_PER_SECTION = 180; // about a minute of speaking
const MAX_SECTIONS = 8;
const POINT_WORDS = 8;

/** A heading: a short line that doesn't end like a sentence ("Introduction", "Our method"). */
function isHeading(paragraph) {
    const words = countWords(paragraph);
    return words > 0 && words <= 8 && !/[.!?…,;:]$/.test(paragraph);
}

// Words a cue shouldn't end on ("…the end of the" reads broken). English and Filipino.
const DANGLING = new Set([
    ...'a an the of to and or but for in on at by with from as that this is are was i we you my our'.split(' '),
    ...'ang ng sa na ay mga si ni kay para kung pero'.split(' '),
]);
const CUE_WORDS = 10; // a sentence this short is a cue as it is

/**
 * A key point made from a sentence: short, whole words, no "…" and no cut-off clause. Longer sentences end
 * at their first natural break (bracket, dash, colon, semicolon or comma) if that leaves 3 to 10 words,
 * otherwise after about 8 words, never on a word like "the" or "ng". Same rule as the Brain.
 */
export function cue(sentence) {
    const trim = (text) => text.trim().replace(/[.,;:!?…(]+$/, '');
    const words = sentence.trim().split(/\s+/);
    if (words.length <= CUE_WORDS) return trim(sentence);
    const brk = sentence.search(/\s*(\(|\s[-–—]\s|[,;:])/);
    if (brk > 0) {
        const before = sentence.slice(0, brk).trim().split(/\s+/);
        if (before.length >= 3 && before.length <= CUE_WORDS) return trim(before.join(' '));
    }
    const kept = words.slice(0, POINT_WORDS);
    const bare = (word) => word.toLowerCase().replace(/[.,;:!?…()"']/g, '');
    while (kept.length > 3 && DANGLING.has(bare(kept.at(-1)))) kept.pop();
    return trim(kept.join(' '));
}

/** A cue from the first sentence of the section's first few paragraphs (headings are titles, not points). */
function pointsFor(paragraphs) {
    return paragraphs
        .filter((paragraph) => !isHeading(paragraph))
        .slice(0, 3)
        .map((paragraph) => cue(paragraph.split(/(?<=[.!?…])\s+/)[0]));
}

/** Indexes of the paragraphs that start a section. */
function sectionStarts(paragraphs) {
    const headings = paragraphs
        .map((paragraph, index) => (index > 0 && index < paragraphs.length - 1 && isHeading(paragraph) ? index : -1))
        .filter((index) => index > 0);
    const starts = [0, ...headings];
    if (starts.length >= 2 && starts.length <= MAX_SECTIONS + 2) return starts;

    const total = paragraphs.reduce((sum, paragraph) => sum + countWords(paragraph), 0);
    const count = Math.max(1, Math.min(MAX_SECTIONS, Math.round(total / WORDS_PER_SECTION)));
    const goal = total / count;
    const even = [0];
    let running = 0;
    paragraphs.forEach((paragraph, index) => {
        if (index > 0 && running >= goal * even.length && even.length < count) even.push(index);
        running += countWords(paragraph);
    });
    return even;
}

/** What an upload answers, made from typed text: { file, sections, ai: false, warnings }. */
export function scriptFromText(text) {
    const paragraphs = paragraphsOf(text);
    const starts = sectionStarts(paragraphs);
    const sections = starts.map((start, number) => {
        const chunk = paragraphs.slice(start, starts[number + 1] ?? paragraphs.length);
        return {
            id: newSectionId(),
            title: isHeading(chunk[0]) ? chunk[0] : `Part ${number + 1}`,
            script: chunk.join('\n\n'),
            points: pointsFor(chunk).map((point) => ({ id: newSectionId(), text: point })),
            slideIds: [],
        };
    });
    const words = paragraphs.reduce((sum, paragraph) => sum + countWords(paragraph), 0);
    return {
        file: { id: `typed-${Date.now()}`, name: 'Typed script', kind: 'script', words, typed: true },
        sections,
        ai: false,
        warnings: [
            {
                code: 'typed',
                message:
                    'We split your script into parts for you. Rename them, move the breaks, and check the key points.',
            },
        ],
    };
}