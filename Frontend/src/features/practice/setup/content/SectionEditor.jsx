// FRONTEND ONLY: no backend yet. The section editor on setup step 4 (Guided): the sections AI made from
// your upload. Visual outlines show each section's slides; Memorized script shows each section's exact
// script (editable) and its key points.
// - Drag a section (by its dots or its header) or a slide to move it; ↑ ↓ on a section's dots move it too.
// - Click slides, or tick sections, to highlight them; the bar on top then moves, merges, splits or removes
//   them together.
// - Each section can be renamed, split in two, merged with the next one, or removed.
// - Removed sections and slides go to the Removed tab, where you can restore them. Undo reverses the last change.
// The edits themselves are in sectionEdits.js.

import { useState } from 'react';
import { Check, ChevronDown, GripVertical, Merge, Pencil, Plus, Scissors, Trash2, Undo2, X } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';
import Pill from '../../../groups/components/Pill';
import RemovedList from './RemovedList';
import ScriptSection from './ScriptSection';
import {
    blankSection,
    countWords,
    inSlideOrder,
    mergeSections,
    moveSection,
    moveSlides,
    removeSections,
    removeSlides,
    restoreAll,
    restoreSection,
    restoreSlide,
    paragraphsOf,
    sectionFromSlides,
    splitScript,
    splitSection,
} from './sectionEdits';
import SlideGrid from './SlideGrid';

const iconButton =
    'grid size-8 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink disabled:pointer-events-none disabled:opacity-30';
const barButton =
    'inline-flex h-8 items-center gap-1 rounded-full border border-white/30 px-3 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40';

/**
 * kind: 'slides' (visual outlines) or 'points' (memorized script).
 * sections: [{ id, title, slideIds, script, points }]; slides: { [id]: { id, number, title } };
 * removed: { sections, slides }. `onChange({ sections, removed })` saves both.
 */
export default function SectionEditor({ kind, sections, slides, removed, onChange }) {
    const [view, setView] = useState('sections'); // 'sections' | 'removed'
    const [closed, setClosed] = useState(() => new Set());
    const [renamingId, setRenamingId] = useState(null);
    const [splittingId, setSplittingId] = useState(null);
    const [drag, setDrag] = useState(null);
    const [selection, setSelection] = useState({ kind: null, ids: [] }); // kind: 'slides' | 'sections'
    const [history, setHistory] = useState([]); // [{ label, sections, removed }] newest last

    const isSlides = kind === 'slides';
    const lastChange = history.at(-1);
    const removedCount = removed.sections.length + removed.slides.length;
    const selectedSlides = new Set(selection.kind === 'slides' ? selection.ids : []);
    const selectedSections = new Set(selection.kind === 'sections' ? selection.ids : []);

    /** Saves a change you can undo. Clears the highlight and split mode, which may not apply any more. */
    function commit(label, next) {
        setHistory((list) => [...list.slice(-19), { label, sections, removed }]);
        onChange({ sections: next.sections ?? sections, removed: next.removed ?? removed });
        setSelection({ kind: null, ids: [] });
        setSplittingId(null);
    }

    function undo() {
        setHistory((list) => list.slice(0, -1));
        onChange({ sections: lastChange.sections, removed: lastChange.removed });
    }

    /** Small edits (title while typing, script, key points) aren't undo steps. */
    function update(id, changes) {
        onChange({
            sections: sections.map((section) => (section.id === id ? { ...section, ...changes } : section)),
            removed,
        });
    }

    function toggleOpen(id) {
        setClosed((current) => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function toggleSelected(selectionKind, id) {
        setSelection((current) => {
            const ids = current.kind === selectionKind ? current.ids : [];
            return {
                kind: selectionKind,
                ids: ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
            };
        });
    }

    // ---- Changes ----

    function handleMoveSection(id, toIndex) {
        const next = moveSection(sections, id, toIndex);
        if (next !== sections) commit(`Moved “${nameOf(findSection(id))}”`, { sections: next });
    }

    function handleMoveSlides(ids, toSectionId, toIndex) {
        const ordered = inSlideOrder(sections, ids);
        const next = moveSlides(sections, ordered, toSectionId, toIndex);
        if (JSON.stringify(next) === JSON.stringify(sections)) return;
        commit(ordered.length === 1 ? `Moved slide ${slides[ordered[0]].number}` : `Moved ${ordered.length} slides`, {
            sections: next,
        });
    }

    function handleMerge(ids) {
        const names = sections.filter((section) => ids.includes(section.id)).map(nameOf);
        commit(`Merged ${names.map((name) => `“${name}”`).join(' and ')}`, { sections: mergeSections(sections, ids) });
    }

    function handleSplit(sectionId, atIndex) {
        const result = (isSlides ? splitSection : splitScript)(sections, sectionId, atIndex);
        commit(`Split “${nameOf(findSection(sectionId))}”`, { sections: result.sections });
        setRenamingId(result.newId);
    }

    function handleNewSection(slideIds) {
        const result = sectionFromSlides(sections, slideIds);
        commit(
            slideIds.length === 1
                ? 'Made a new section from a slide'
                : `Made a new section from ${slideIds.length} slides`,
            {
                sections: result.sections,
            },
        );
        setRenamingId(result.newId);
    }

    function handleRemoveSections(ids) {
        const names = sections.filter((section) => ids.includes(section.id)).map(nameOf);
        commit(
            ids.length === 1 ? `Removed “${names[0]}”` : `Removed ${ids.length} sections`,
            removeSections(sections, removed, ids),
        );
    }

    function handleRemoveSlides(ids) {
        const label = ids.length === 1 ? `Removed slide ${slides[ids[0]].number}` : `Removed ${ids.length} slides`;
        commit(label, removeSlides(sections, removed, ids));
    }

    function handleAddSection() {
        const section = blankSection();
        commit('Added a section', { sections: [...sections, section] });
        setRenamingId(section.id);
    }

    function findSection(id) {
        return sections.find((section) => section.id === id);
    }

    const itemCount = isSlides
        ? sections.reduce((sum, section) => sum + section.slideIds.length, 0)
        : sections.reduce((sum, section) => sum + countWords(section.script), 0);

    return (
        <Panel
            title={isSlides ? 'Presentation sections' : 'Script sections'}
            subtitle={
                isSlides
                    ? 'Drag sections and slides to reorder. Click slides to highlight several. Rename, split, merge or remove sections.'
                    : 'Drag sections to reorder. Tick sections to highlight several. Edit each section’s script and key points, or rename, split, merge or remove sections.'
            }
            action={
                <Pill tone="success">
                    {plural(sections.length, 'section')} · {plural(itemCount, isSlides ? 'slide' : 'word')}
                </Pill>
            }
        >
            <div role="tablist" aria-label="Sections or removed" className="mt-4 flex gap-1 rounded-xl bg-canvas p-1">
                <TabButton selected={view === 'sections'} onClick={() => setView('sections')}>
                    Sections · {sections.length}
                </TabButton>
                <TabButton selected={view === 'removed'} onClick={() => setView('removed')}>
                    Removed · {removedCount}
                </TabButton>
            </div>

            {lastChange && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-canvas px-3 py-2 text-xs text-ink">
                    <span className="truncate">{lastChange.label}</span>
                    <button
                        type="button"
                        onClick={undo}
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand hover:underline"
                    >
                        <Undo2 aria-hidden="true" className="size-3.5" />
                        Undo
                    </button>
                </div>
            )}

            {view === 'removed' ? (
                <RemovedList
                    kind={kind}
                    removed={removed}
                    slides={slides}
                    sectionName={(id) => {
                        const section = findSection(id);
                        return section ? nameOf(section) : null;
                    }}
                    onRestoreSection={(entry) =>
                        commit(`Restored “${nameOf(entry.section)}”`, restoreSection(sections, removed, entry))
                    }
                    onRestoreSlide={(entry) =>
                        commit(`Restored slide ${slides[entry.slideId].number}`, restoreSlide(sections, removed, entry))
                    }
                    onRestoreAll={() => commit('Restored everything', restoreAll(sections, removed))}
                />
            ) : (
                <>
                    {selection.ids.length > 0 && (
                        <SelectionBar
                            selection={selection}
                            sections={sections}
                            onClear={() => setSelection({ kind: null, ids: [] })}
                            onMoveTo={(sectionId) =>
                                handleMoveSlides(selection.ids, sectionId, findSection(sectionId).slideIds.length)
                            }
                            onNewSection={() => handleNewSection(selection.ids)}
                            onMerge={() => handleMerge(selection.ids)}
                            onRemove={() =>
                                selection.kind === 'slides'
                                    ? handleRemoveSlides(inSlideOrder(sections, selection.ids))
                                    : handleRemoveSections(selection.ids)
                            }
                        />
                    )}

                    <ol className="mt-3 flex flex-col gap-2">
                        {sections.map((section, index) => {
                            const open = !closed.has(section.id) || splittingId === section.id;
                            const isLast = index === sections.length - 1;
                            const itemsInSection = isSlides
                                ? section.slideIds.length
                                : paragraphsOf(section.script).length;
                            const isSelected = selectedSections.has(section.id);
                            const splitting = splittingId === section.id;
                            return (
                                <li
                                    key={section.id}
                                    onDragOver={(event) => drag?.type === 'section' && event.preventDefault()}
                                    onDrop={(event) => {
                                        if (drag?.type !== 'section') return;
                                        event.preventDefault();
                                        handleMoveSection(drag.id, index);
                                        setDrag(null);
                                    }}
                                    className={cn(
                                        'rounded-xl border bg-white transition-colors',
                                        isSelected ? 'border-accent ring-2 ring-accent/60' : 'border-divider',
                                        splitting && 'border-brand',
                                        drag?.type === 'section' && drag.id === section.id && 'opacity-50',
                                    )}
                                >
                                    {/* The whole header drags the section. */}
                                    <div
                                        draggable={renamingId !== section.id}
                                        onDragStart={() => setDrag({ type: 'section', id: section.id })}
                                        onDragEnd={() => setDrag(null)}
                                        className={cn(
                                            'flex cursor-grab items-center gap-2 rounded-t-xl px-3 py-2.5',
                                            isSelected && 'bg-accent-soft',
                                        )}
                                    >
                                        <button
                                            type="button"
                                            onKeyDown={(event) => {
                                                if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                                                    event.preventDefault();
                                                    handleMoveSection(
                                                        section.id,
                                                        index + (event.key === 'ArrowUp' ? -1 : 1),
                                                    );
                                                }
                                            }}
                                            aria-label={`Move ${nameOf(section)} (drag, or use the arrow keys)`}
                                            className="cursor-grab text-muted hover:text-ink"
                                        >
                                            <GripVertical aria-hidden="true" className="size-4" />
                                        </button>
                                        <button
                                            type="button"
                                            role="checkbox"
                                            aria-checked={isSelected}
                                            aria-label={`Highlight ${nameOf(section)}`}
                                            onClick={() => toggleSelected('sections', section.id)}
                                            className={cn(
                                                'grid size-5 shrink-0 place-items-center rounded-md border',
                                                isSelected
                                                    ? 'border-accent bg-accent text-ink'
                                                    : 'border-line bg-white',
                                            )}
                                        >
                                            {isSelected && <Check aria-hidden="true" className="size-3.5" />}
                                        </button>
                                        <span className="w-4 text-sm font-semibold text-ink">{index + 1}</span>

                                        <div className="min-w-0 flex-1">
                                            {renamingId === section.id ? (
                                                <input
                                                    autoFocus
                                                    value={section.title}
                                                    maxLength={60}
                                                    onChange={(event) =>
                                                        update(section.id, { title: event.target.value })
                                                    }
                                                    onKeyDown={(event) => {
                                                        if (['Enter', 'Escape'].includes(event.key))
                                                            setRenamingId(null);
                                                    }}
                                                    onBlur={() => setRenamingId(null)}
                                                    aria-label={`Section ${index + 1} name`}
                                                    className="h-8 w-full cursor-text rounded-lg border border-brand bg-white px-2.5 text-sm font-semibold text-ink outline-none"
                                                />
                                            ) : (
                                                <p
                                                    className={cn(
                                                        'truncate text-sm font-semibold',
                                                        section.title.trim() ? 'text-ink' : 'text-danger',
                                                    )}
                                                >
                                                    {section.title.trim() || 'Needs a name'}
                                                </p>
                                            )}
                                            <p className="text-xs text-muted">
                                                {isSlides ? slideSummary(section, slides) : pointSummary(section)}
                                            </p>
                                        </div>

                                        <div className="flex">
                                            <IconButton
                                                label={`Rename ${nameOf(section)}`}
                                                title="Rename"
                                                onClick={() => setRenamingId(section.id)}
                                            >
                                                <Pencil aria-hidden="true" className="size-4" />
                                            </IconButton>
                                            <IconButton
                                                label={`Split ${nameOf(section)}`}
                                                title={
                                                    itemsInSection < 2
                                                        ? isSlides
                                                            ? 'Needs at least 2 slides to split'
                                                            : 'Needs at least 2 paragraphs to split'
                                                        : 'Split into two sections'
                                                }
                                                disabled={itemsInSection < 2}
                                                onClick={() => setSplittingId(splitting ? null : section.id)}
                                            >
                                                <Scissors aria-hidden="true" className="size-4" />
                                            </IconButton>
                                            <IconButton
                                                label={`Merge ${nameOf(section)} with the next section`}
                                                title={
                                                    isLast ? 'No section after this one' : 'Merge with the next section'
                                                }
                                                disabled={isLast}
                                                onClick={() => handleMerge([section.id, sections[index + 1].id])}
                                            >
                                                <Merge aria-hidden="true" className="size-4" />
                                            </IconButton>
                                            <IconButton
                                                label={`Remove ${nameOf(section)}`}
                                                title="Remove section (you can restore it)"
                                                disabled={sections.length === 1}
                                                onClick={() => handleRemoveSections([section.id])}
                                                className="hover:text-danger"
                                            >
                                                <Trash2 aria-hidden="true" className="size-4" />
                                            </IconButton>
                                            <IconButton
                                                label={`${open ? 'Hide' : 'Show'} ${isSlides ? 'slides' : 'script'} of ${nameOf(section)}`}
                                                expanded={open}
                                                onClick={() => toggleOpen(section.id)}
                                            >
                                                <ChevronDown
                                                    aria-hidden="true"
                                                    className={cn('size-4 transition-transform', open && 'rotate-180')}
                                                />
                                            </IconButton>
                                        </div>
                                    </div>

                                    {open && (
                                        <div className="border-t border-divider px-3 py-3">
                                            {splitting && (
                                                <p className="mb-2 flex items-center justify-between gap-3 rounded-lg bg-brand-soft px-3 py-2 text-xs text-brand-dark">
                                                    Pick where the new section starts.
                                                    <button
                                                        type="button"
                                                        onClick={() => setSplittingId(null)}
                                                        className="font-semibold hover:underline"
                                                    >
                                                        Cancel
                                                    </button>
                                                </p>
                                            )}
                                            {isSlides ? (
                                                <SlideGrid
                                                    section={section}
                                                    sections={sections}
                                                    slides={slides}
                                                    drag={drag}
                                                    setDrag={setDrag}
                                                    selected={selectedSlides}
                                                    onToggle={(slideId) => toggleSelected('slides', slideId)}
                                                    onMove={handleMoveSlides}
                                                    onRemove={handleRemoveSlides}
                                                    onNewSection={handleNewSection}
                                                    splitting={splitting}
                                                    onSplitAt={(atIndex) => handleSplit(section.id, atIndex)}
                                                />
                                            ) : (
                                                <ScriptSection
                                                    section={section}
                                                    onChange={(changes) => update(section.id, changes)}
                                                    splitting={splitting}
                                                    onSplitAt={(atIndex) => handleSplit(section.id, atIndex)}
                                                />
                                            )}
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ol>

                    <button
                        type="button"
                        onClick={handleAddSection}
                        className="mt-3 flex h-10 w-full items-center justify-center gap-1 rounded-full border border-line text-sm font-semibold text-ink hover:bg-canvas"
                    >
                        <Plus aria-hidden="true" className="size-4" />
                        Add section
                    </button>
                </>
            )}
        </Panel>
    );
}

/** The dark bar shown while slides or sections are highlighted. */
function SelectionBar({ selection, sections, onClear, onMoveTo, onNewSection, onMerge, onRemove }) {
    const count = selection.ids.length;
    const slidesPicked = selection.kind === 'slides';

    return (
        <div className="sticky top-2 z-10 mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-brand-dark px-3 py-2 text-white shadow-lg">
            <span className="mr-auto text-xs font-semibold">
                {plural(count, slidesPicked ? 'slide' : 'section')} highlighted
            </span>
            {slidesPicked ? (
                <>
                    <label className="sr-only" htmlFor="move-selected">
                        Move highlighted slides to
                    </label>
                    <select
                        id="move-selected"
                        value=""
                        onChange={(event) => event.target.value && onMoveTo(event.target.value)}
                        className="h-8 rounded-full border border-white/30 bg-brand-dark px-3 text-xs font-semibold text-white"
                    >
                        <option value="">Move to…</option>
                        {sections.map((section) => (
                            <option key={section.id} value={section.id}>
                                {nameOf(section)}
                            </option>
                        ))}
                    </select>
                    <button type="button" onClick={onNewSection} className={barButton}>
                        <Scissors aria-hidden="true" className="size-3.5" />
                        New section
                    </button>
                </>
            ) : (
                <button type="button" onClick={onMerge} disabled={count < 2} className={barButton}>
                    <Merge aria-hidden="true" className="size-3.5" />
                    Merge
                </button>
            )}
            <button
                type="button"
                onClick={onRemove}
                disabled={!slidesPicked && count === sections.length}
                className={barButton}
            >
                <Trash2 aria-hidden="true" className="size-3.5" />
                Remove
            </button>
            <button type="button" onClick={onClear} aria-label="Clear highlight" className={cn(barButton, 'px-2')}>
                <X aria-hidden="true" className="size-3.5" />
            </button>
        </div>
    );
}

function TabButton({ selected, onClick, children }) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={onClick}
            className={cn(
                'flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                selected ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink',
            )}
        >
            {children}
        </button>
    );
}

function IconButton({ label, title, expanded, disabled, onClick, className, children }) {
    return (
        <button
            type="button"
            aria-label={label}
            aria-expanded={expanded}
            title={title}
            disabled={disabled}
            onClick={onClick}
            className={cn(iconButton, className)}
        >
            {children}
        </button>
    );
}

function nameOf(section) {
    return section.title.trim() || 'Untitled section';
}

function plural(count, word) {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/** "Slides 3 to 4", "Slide 7", "Slides 3, 5, 6" or "No slides". */
function slideSummary(section, slides) {
    const numbers = section.slideIds.map((id) => slides[id].number);
    if (numbers.length === 0) return 'No slides';
    if (numbers.length === 1) return `Slide ${numbers[0]}`;
    const inOrder = numbers.every((number, index) => index === 0 || number === numbers[index - 1] + 1);
    return inOrder ? `Slides ${numbers[0]} to ${numbers.at(-1)}` : `Slides ${numbers.join(', ')}`;
}

/** "123 words · 5 key points" or "No script yet · 2 key points". */
function pointSummary(section) {
    const words = countWords(section.script);
    return `${words ? plural(words, 'word') : 'No script yet'} · ${plural(section.points.length, 'key point')}`;
}