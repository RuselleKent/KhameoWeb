// FRONTEND ONLY: no backend yet. "Presentation Sections" on setup step 4: the sections AI made from the
// upload. Click a row to open or close it; drag the handle (or use ↑ ↓ on it) to reorder.

import { useState } from 'react';
import { ChevronDown, GripVertical, Plus, Trash2 } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';
import Pill from '../../../groups/components/Pill';

/** `sections`: [{ id, title, from, to, minutes }]. `onChange(sections)` saves the new list. */
export default function SectionList({ sections, onChange }) {
    // The first section starts open, like the design.
    const [open, setOpen] = useState(() => new Set(sections[0] ? [sections[0].id] : []));
    const [dragId, setDragId] = useState(null);
    const totalMinutes = sections.reduce((sum, section) => sum + section.minutes, 0);

    function toggle(id) {
        setOpen((current) => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function moveTo(id, targetIndex) {
        const list = sections.filter((section) => section.id !== id);
        list.splice(targetIndex, 0, sections.find((section) => section.id === id));
        onChange(list);
    }

    function remove(id) {
        onChange(sections.filter((section) => section.id !== id));
    }

    function add() {
        const last = sections.at(-1);
        const from = last ? last.to + 1 : 1;
        const section = { id: `section-${Date.now()}`, title: 'New section', from, to: from, minutes: 1 };
        onChange([...sections, section]);
        setOpen((current) => new Set(current).add(section.id));
    }

    function rename(id, title) {
        onChange(sections.map((section) => (section.id === id ? { ...section, title } : section)));
    }

    return (
        <Panel
            title="Presentation Sections"
            action={
                <Pill tone="success">
                    {sections.length} sections · {totalMinutes}:00 min
                </Pill>
            }
        >
            <ol className="mt-4 flex max-h-[560px] flex-col gap-2 overflow-y-auto pr-1">
                {sections.map((section, index) => {
                    const isOpen = open.has(section.id);
                    return (
                        <li
                            key={section.id}
                            onDragOver={(event) => event.preventDefault()}
                            onDrop={() => dragId && moveTo(dragId, index)}
                            className={cn(
                                'rounded-xl border border-divider bg-white',
                                dragId === section.id && 'opacity-50',
                            )}
                        >
                            <div className="flex items-center gap-2 px-3 py-2.5">
                                <button
                                    type="button"
                                    draggable
                                    onDragStart={() => setDragId(section.id)}
                                    onDragEnd={() => setDragId(null)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'ArrowUp' && index > 0) {
                                            event.preventDefault();
                                            moveTo(section.id, index - 1);
                                        }
                                        if (event.key === 'ArrowDown' && index < sections.length - 1) {
                                            event.preventDefault();
                                            moveTo(section.id, index + 1);
                                        }
                                    }}
                                    aria-label={`Reorder ${section.title} (drag, or use the arrow keys)`}
                                    className="cursor-grab text-muted hover:text-ink"
                                >
                                    <GripVertical aria-hidden="true" className="size-4" />
                                </button>
                                <button
                                    type="button"
                                    aria-expanded={isOpen}
                                    onClick={() => toggle(section.id)}
                                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                >
                                    <span className="text-sm font-semibold text-ink">{index + 1}</span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold text-ink">
                                            {section.title}
                                        </span>
                                        <span className="block text-xs text-muted">{slideRange(section)}</span>
                                    </span>
                                    <span className="text-sm text-ink tabular-nums">{section.minutes}:00 min</span>
                                    <ChevronDown
                                        aria-hidden="true"
                                        className={cn('size-4 text-muted transition-transform', isOpen && 'rotate-180')}
                                    />
                                </button>
                            </div>

                            {isOpen && (
                                <div className="border-t border-divider px-3 py-3">
                                    <input
                                        value={section.title}
                                        onChange={(event) => rename(section.id, event.target.value)}
                                        aria-label={`Section ${index + 1} title`}
                                        className="h-9 w-full rounded-lg border border-field bg-white px-3 text-xs text-ink outline-none focus:border-brand"
                                    />
                                    {/* FRONTEND ONLY: numbered tiles until the backend sends slide images. */}
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {Array.from({ length: section.to - section.from + 1 }, (_, offset) => (
                                            <span
                                                key={offset}
                                                className="grid h-20 w-32 place-items-center rounded-lg bg-brand-soft text-xs font-semibold text-brand"
                                            >
                                                Slide {section.from + offset}
                                            </span>
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => remove(section.id)}
                                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline"
                                    >
                                        <Trash2 aria-hidden="true" className="size-3.5" />
                                        Remove section
                                    </button>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ol>

            <button
                type="button"
                onClick={add}
                className="mt-3 flex h-10 w-full items-center justify-center gap-1 rounded-full border border-line text-sm font-semibold text-ink hover:bg-canvas"
            >
                <Plus aria-hidden="true" className="size-4" />
                Add section
            </button>
        </Panel>
    );
}

function slideRange(section) {
    return section.from === section.to ? `Slide ${section.from}` : `Slides ${section.from} to ${section.to}`;
}