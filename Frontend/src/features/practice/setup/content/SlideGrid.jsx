// FRONTEND ONLY: no backend yet. The slides inside one section of the section editor.
// - Click a slide to highlight it (click more to pick several); highlighted slides move or get removed together.
// - Drag a slide (by its dots or anywhere on it) onto another slide, in any section, to put it there, or onto a
//   section's empty space to add it at the end. Dragging a highlighted slide brings the other highlighted ones.
// - While splitting, "New section starts here" appears on each slide after the first.
// - The ⋮ menu does the same without dragging.

import { GripVertical, Check } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import ActionMenu from '../components/ActionMenu';

/**
 * `drag` is { type: 'slide', ids } or { type: 'section', id } while something is being dragged.
 * `selected` is a Set of highlighted slide ids. `onMove(ids, sectionId, index)` puts slides at `index`.
 */
export default function SlideGrid({
    section,
    sections,
    slides,
    drag,
    setDrag,
    selected,
    onToggle,
    onMove,
    onRemove,
    onNewSection,
    splitting,
    onSplitAt,
}) {
    const ids = section.slideIds;
    const draggingSlides = drag?.type === 'slide';

    function dropAt(event, index) {
        if (!draggingSlides) return;
        event.preventDefault();
        event.stopPropagation();
        onMove(drag.ids, section.id, index);
        setDrag(null);
    }

    return (
        <div
            onDragOver={(event) => draggingSlides && event.preventDefault()}
            onDrop={(event) => dropAt(event, ids.length)}
            className={cn(
                'grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2 rounded-xl p-1',
                draggingSlides && 'bg-brand-soft/40 outline-1 outline-brand/30 outline-dashed',
            )}
        >
            {ids.map((slideId, index) => {
                const slide = slides[slideId];
                const isSelected = selected.has(slideId);
                const otherSections = sections.filter((item) => item.id !== section.id);
                return (
                    <div
                        key={slideId}
                        draggable={!splitting}
                        // A click anywhere on the slide highlights it (the round check does the same by keyboard).
                        onClick={() => !splitting && onToggle(slideId)}
                        onDragStart={(event) => {
                            event.stopPropagation();
                            setDrag({ type: 'slide', ids: isSelected ? [...selected] : [slideId] });
                        }}
                        onDragEnd={() => setDrag(null)}
                        onDragOver={(event) => draggingSlides && event.preventDefault()}
                        onDrop={(event) => dropAt(event, index)}
                        className={cn(
                            'relative flex aspect-video cursor-grab flex-col justify-between rounded-lg border p-2 transition-colors select-none',
                            isSelected
                                ? 'border-accent bg-accent-soft ring-2 ring-accent/60'
                                : 'border-divider bg-brand-soft hover:border-brand/40',
                            slide.image_url && !isSelected && 'bg-white',
                            draggingSlides && drag.ids.includes(slideId) && 'opacity-40',
                        )}
                    >
                        {slide.image_url && (
                            // The real slide, as it will show during the practice. Controls sit on top of it.
                            <img
                                src={slide.image_url}
                                alt=""
                                draggable={false}
                                loading="lazy"
                                className="pointer-events-none absolute inset-0 size-full rounded-lg object-contain"
                            />
                        )}
                        <span className="relative flex items-start gap-1 pr-6">
                            <GripVertical
                                aria-hidden="true"
                                className={cn(
                                    'mt-px size-3.5 shrink-0',
                                    slide.image_url ? 'rounded-sm bg-white/80 text-ink' : 'text-brand-dark/60',
                                )}
                            />
                            {/* Without a picture (none sent yet, or it couldn't be drawn), the title stands in. */}
                            <span
                                className={cn(
                                    'line-clamp-2 text-[11px] font-semibold text-brand-dark',
                                    slide.image_url && 'sr-only',
                                )}
                            >
                                {slide.title}
                            </span>
                        </span>
                        <span className="relative flex items-center justify-between">
                            <span className="grid size-5 place-items-center rounded-full bg-brand-dark text-[10px] font-semibold text-white">
                                {slide.number}
                            </span>
                            <button
                                type="button"
                                role="checkbox"
                                aria-checked={isSelected}
                                aria-label={`Highlight slide ${slide.number}: ${slide.title}`}
                                disabled={splitting}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onToggle(slideId);
                                }}
                                className={cn(
                                    'grid size-5 place-items-center rounded-full border',
                                    isSelected ? 'border-accent bg-accent text-ink' : 'border-brand/30 bg-white/80',
                                )}
                            >
                                {isSelected && <Check aria-hidden="true" className="size-3" />}
                            </button>
                        </span>

                        {/* The menu's own clicks shouldn't highlight the slide. */}
                        <div className="absolute top-1.5 right-1.5" onClick={(event) => event.stopPropagation()}>
                            <ActionMenu
                                label={`Slide ${slide.number} actions`}
                                items={[
                                    {
                                        label: 'Move earlier',
                                        disabled: index === 0,
                                        onSelect: () => onMove([slideId], section.id, index - 1),
                                    },
                                    {
                                        label: 'Move later',
                                        disabled: index === ids.length - 1,
                                        onSelect: () => onMove([slideId], section.id, index + 2),
                                    },
                                    {
                                        label: 'Start a new section from here',
                                        disabled: index === 0,
                                        onSelect: () => onSplitAt(index),
                                    },
                                    { label: 'Make it its own section', onSelect: () => onNewSection([slideId]) },
                                    ...(otherSections.length > 0 ? [{ heading: 'Move to section' }] : []),
                                    ...otherSections.map((target) => ({
                                        label: target.title.trim() || 'Untitled section',
                                        onSelect: () => onMove([slideId], target.id, target.slideIds.length),
                                    })),
                                    { heading: 'Remove' },
                                    { label: 'Remove slide', danger: true, onSelect: () => onRemove([slideId]) },
                                ]}
                            />
                        </div>

                        {splitting && index > 0 && (
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onSplitAt(index);
                                }}
                                className="absolute inset-x-1.5 bottom-1.5 rounded-md bg-brand-dark px-2 py-1 text-[10px] font-semibold text-white hover:bg-brand"
                            >
                                New section starts here
                            </button>
                        )}
                    </div>
                );
            })}

            {ids.length === 0 && (
                <p className="col-span-full rounded-lg border border-dashed border-line px-3 py-5 text-center text-xs text-muted">
                    No slides yet. Drag slides here, or use “Move to section” on a slide.
                </p>
            )}
        </div>
    );
}