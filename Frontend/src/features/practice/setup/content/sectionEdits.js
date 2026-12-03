// FRONTEND ONLY: the section editor's changes as plain functions (no backend calls, nothing on screen).
// Each takes the current sections (and the Removed lists) and returns new ones; nothing is changed in place.
// Section: { id, title, slideIds: [slideId], script, points: [{ id, text }] }
//   Visual outlines use slideIds; Memorized script uses script (paragraphs split by a blank line) and points.
// Removed: { sections: [{ section, index }], slides: [{ slideId, sectionId }] }

let created = 0;

/** An id for a section made here. BACKEND: real ids come back when the session is saved. */
export function newSectionId() {
    created += 1;
    return `section-new-${Date.now()}-${created}`;
}

export function blankSection(title = 'New section') {
    return { id: newSectionId(), title, slideIds: [], script: '', points: [] };
}

/** A script's paragraphs: text between blank lines, trimmed, empty ones left out. */
export function paragraphsOf(script = '') {
    return script
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
}

export function countWords(text = '') {
    return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** Moves a section to `toIndex`. */
export function moveSection(sections, id, toIndex) {
    const from = sections.findIndex((section) => section.id === id);
    if (from === toIndex || toIndex < 0 || toIndex >= sections.length) return sections;
    const list = sections.filter((section) => section.id !== id);
    list.splice(toIndex, 0, sections[from]);
    return list;
}

/** The slide ids in the order they appear across all sections. */
export function inSlideOrder(sections, ids) {
    const order = sections.flatMap((section) => section.slideIds);
    return [...ids].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

/** Puts slides (kept in their order) at `toIndex` of a section, counted before they're taken out. */
export function moveSlides(sections, ids, toSectionId, toIndex) {
    const target = sections.find((section) => section.id === toSectionId);
    const movingBefore = target.slideIds.slice(0, toIndex).filter((id) => ids.includes(id)).length;
    const index = toIndex - movingBefore;
    return sections.map((section) => {
        let list = section.slideIds.filter((id) => !ids.includes(id));
        if (section.id === toSectionId) list = [...list.slice(0, index), ...ids, ...list.slice(index)];
        return { ...section, slideIds: list };
    });
}

/** Merges sections into the first of them (in list order): slides, scripts and key points are joined. */
export function mergeSections(sections, ids) {
    const chosen = sections.filter((section) => ids.includes(section.id));
    const [first, ...rest] = chosen;
    const merged = {
        ...first,
        slideIds: chosen.flatMap((section) => section.slideIds),
        script: chosen
            .map((section) => (section.script ?? '').trim())
            .filter(Boolean)
            .join('\n\n'),
        points: chosen.flatMap((section) => section.points),
    };
    const restIds = rest.map((section) => section.id);
    return sections.filter((section) => !restIds.includes(section.id)).map((s) => (s.id === first.id ? merged : s));
}

/**
 * Splits a Visual outlines section in two: the slides from `atIndex` move to a new section right after it.
 * Returns { sections, newId }.
 */
export function splitSection(sections, sectionId, atIndex) {
    const index = sections.findIndex((section) => section.id === sectionId);
    const section = sections[index];
    const second = {
        ...blankSection(partTwo(section)),
        slideIds: section.slideIds.slice(atIndex),
    };
    const first = { ...section, slideIds: section.slideIds.slice(0, atIndex) };
    return replaceWithTwo(sections, index, first, second);
}

/**
 * Splits a Memorized script section in two: the paragraphs from `atIndex` move to a new section right after it.
 * The key points are shared out in the same proportion; you can edit them after. Returns { sections, newId }.
 */
export function splitScript(sections, sectionId, atIndex) {
    const index = sections.findIndex((section) => section.id === sectionId);
    const section = sections[index];
    const paragraphs = paragraphsOf(section.script);
    const pointCut = Math.round((section.points.length * atIndex) / paragraphs.length);
    const second = {
        ...blankSection(partTwo(section)),
        script: paragraphs.slice(atIndex).join('\n\n'),
        points: section.points.slice(pointCut),
    };
    const first = {
        ...section,
        script: paragraphs.slice(0, atIndex).join('\n\n'),
        points: section.points.slice(0, pointCut),
    };
    return replaceWithTwo(sections, index, first, second);
}

function partTwo(section) {
    return `${section.title.trim() || 'Section'} (part 2)`;
}

function replaceWithTwo(sections, index, first, second) {
    const list = [...sections];
    list.splice(index, 1, first, second);
    return { sections: list, newId: second.id };
}

/** Moves the chosen slides into a new section, placed right after the section of the first one. */
export function sectionFromSlides(sections, ids) {
    const ordered = inSlideOrder(sections, ids);
    const fromIndex = sections.findIndex((section) => section.slideIds.includes(ordered[0]));
    const fresh = { ...blankSection(), slideIds: ordered };
    const list = sections.map((section) => ({
        ...section,
        slideIds: section.slideIds.filter((id) => !ordered.includes(id)),
    }));
    list.splice(fromIndex + 1, 0, fresh);
    return { sections: list, newId: fresh.id };
}

/** Takes sections out (with their slides) and keeps them in Removed. */
export function removeSections(sections, removed, ids) {
    const taken = sections
        .map((section, index) => ({ section, index }))
        .filter(({ section }) => ids.includes(section.id));
    return {
        sections: sections.filter((section) => !ids.includes(section.id)),
        removed: { ...removed, sections: [...taken, ...removed.sections] },
    };
}

/** Takes slides out and keeps them in Removed, remembering the section each came from. */
export function removeSlides(sections, removed, ids) {
    const taken = inSlideOrder(sections, ids).map((slideId) => ({
        slideId,
        sectionId: sections.find((section) => section.slideIds.includes(slideId)).id,
    }));
    return {
        sections: sections.map((section) => ({
            ...section,
            slideIds: section.slideIds.filter((id) => !ids.includes(id)),
        })),
        removed: { ...removed, slides: [...taken, ...removed.slides] },
    };
}

/** Puts a removed section back where it was (or at the end). */
export function restoreSection(sections, removed, entry) {
    const list = [...sections];
    list.splice(Math.min(entry.index, list.length), 0, entry.section);
    return {
        sections: list,
        removed: { ...removed, sections: removed.sections.filter((item) => item !== entry) },
    };
}

/**
 * Puts a removed slide back at the end of the section it came from. If that section is gone too,
 * it goes to the last section (or a new "Restored slides" section when there are none).
 */
export function restoreSlide(sections, removed, entry) {
    let list = sections;
    let target = list.find((section) => section.id === entry.sectionId) ?? list.at(-1);
    if (!target) {
        target = blankSection('Restored slides');
        list = [target];
    }
    return {
        sections: list.map((section) =>
            section.id === target.id ? { ...section, slideIds: [...section.slideIds, entry.slideId] } : section,
        ),
        removed: { ...removed, slides: removed.slides.filter((item) => item !== entry) },
    };
}

/** Brings back every removed section, then every removed slide. */
export function restoreAll(sections, removed) {
    let state = { sections, removed };
    // Oldest first, so sections go back in their original order.
    for (const entry of [...removed.sections].reverse()) {
        state = restoreSection(state.sections, state.removed, entry);
    }
    for (const entry of [...removed.slides].reverse()) {
        state = restoreSlide(state.sections, state.removed, entry);
    }
    return state;
}