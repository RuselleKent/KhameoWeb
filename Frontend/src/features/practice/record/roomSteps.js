// FRONTEND ONLY: no backend calls. What the recording room steps through, the room's rules, and its wording.
// A "step" is one thing on screen at a time:
// - Visual outlines: one slide (sections group the slides)
// - Memorized script: one section (its key points are the cues)
// - Practice question: one question
// Moving to another step sends a marker to the Brain, so scoring knows which words belong where.

export const MAX_PAUSES = 3;
export const PAUSE_LIMIT_MS = 3 * 60 * 1000; // a pause ends by itself after 3 minutes
export const COUNTDOWN_SECONDS = 3; // before recording starts, and before it continues after a pause

/**
 * [{ section, item, label }] for a session (see live.api.js for the session's shape).
 * `section` is the index of the section (or question); `item` the slide's index in its section (visual only).
 * `label` goes with the marker the Brain saves.
 */
export function stepsOf(session) {
    if (session.mode === 'question') {
        return session.questions.map((_, index) => ({ section: index, item: null, label: `Question ${index + 1}` }));
    }
    if (session.mode === 'memorized') {
        return session.sections.map((section, index) => ({ section: index, item: null, label: section.title }));
    }
    return session.sections.flatMap((section, sectionIndex) =>
        section.slides.map((slide, slideIndex) => ({
            section: sectionIndex,
            item: slideIndex,
            label: `${section.title} · Slide ${slide.number}`,
        })),
    );
}

/** "Slides 3 to 4", "Slide 5". */
export function slideRange(section) {
    const first = section.slides[0]?.number;
    const last = section.slides.at(-1)?.number;
    return first === last ? `Slide ${first}` : `Slides ${first} to ${last}`;
}

function words(text = '') {
    return text.split(/\s+/).filter(Boolean).length;
}

/** The cards under the room ("Your sections" / "Questions"): [{ title, detail }]. */
export function partsOf(session) {
    if (session.mode === 'question') {
        return session.questions.map((question, index) => ({ title: `Question ${index + 1}`, detail: question.text }));
    }
    return session.sections.map((section) => ({
        title: section.title,
        detail:
            session.mode === 'visual'
                ? slideRange(section)
                : `${section.points.length} key ${section.points.length === 1 ? 'point' : 'points'}`,
    }));
}

/** The heading of the main panel: { title, subtitle }. */
export function panelHeading(session, step) {
    if (session.mode === 'question') {
        return { title: `Question ${step.section + 1}`, subtitle: 'Practice question · No script' };
    }
    const section = session.sections[step.section];
    if (session.mode === 'memorized') {
        const points = `${section.points.length} key ${section.points.length === 1 ? 'point' : 'points'}`;
        const count = words(section.script);
        return { title: section.title, subtitle: count ? `${points} · ${count} words` : points };
    }
    const material = session.material?.name ? ` · ${session.material.name}` : '';
    return { title: section.title, subtitle: `${slideRange(section)}${material}` };
}

/** "Section 1 of 5 · Introduction" or "Question 2 of 8", above the progress bar. */
export function progressLabel(session, step) {
    if (session.mode === 'question') return `Question ${step.section + 1} of ${session.questions.length}`;
    return `Section ${step.section + 1} of ${session.sections.length} · ${session.sections[step.section].title}`;
}

/** What the next step is, between Previous and Next. */
export function upNext(session, steps, index) {
    const next = steps[index + 1];
    if (!next) {
        if (session.mode === 'visual') return 'This is your last slide';
        if (session.mode === 'memorized') return 'This is your last section';
        return 'This is your last question';
    }
    if (session.mode === 'question') return `Next question: Question ${next.section + 1}`;
    if (session.mode === 'memorized') return `Up next: ${session.sections[next.section].title}`;
    const slide = session.sections[next.section].slides[next.item];
    return `Up next: Slide ${slide.number} · ${slide.title}`;
}

/** 252000 → "04:12"; 3723000 → "1:02:03". */
export function formatClock(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
    const seconds = String(total % 60).padStart(2, '0');
    return hours ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
}

/** 29000 → "0:29" (short, for section times). */
export function formatShort(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Adds the time since the current step started to its section's total. */
export function addSectionTime(times, section, ms) {
    if (section === null || ms <= 0) return times;
    return { ...times, [section]: (times[section] ?? 0) + ms };
}
