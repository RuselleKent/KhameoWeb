// FRONTEND ONLY: no backend yet. The Removed tab of the section editor: sections and slides you took out of
// this session, each with Restore. Nothing here is rehearsed or sent with the session.

import { RotateCcw } from 'lucide-react';

/**
 * removed: { sections: [{ section, index }], slides: [{ slideId, sectionId }] }.
 * `sectionName(id)` names the section a slide came from (or null if that section is gone too).
 */
export default function RemovedList({
    kind,
    removed,
    slides,
    sectionName,
    onRestoreSection,
    onRestoreSlide,
    onRestoreAll,
}) {
    const count = removed.sections.length + removed.slides.length;

    if (count === 0) {
        return (
            <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
                Nothing removed. Sections and slides you remove show up here, so you can bring them back.
            </p>
        );
    }

    return (
        <div className="mt-4">
            <div className="flex items-center justify-between">
                <p className="text-xs text-muted">Removed items are left out of this session until you restore them.</p>
                <button
                    type="button"
                    onClick={onRestoreAll}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                    <RotateCcw aria-hidden="true" className="size-3.5" />
                    Restore all
                </button>
            </div>

            {removed.sections.length > 0 && (
                <>
                    <p className="mt-4 text-xs font-semibold text-ink">Sections</p>
                    <ul className="mt-2 space-y-2">
                        {removed.sections.map((entry) => (
                            <li
                                key={entry.section.id}
                                className="flex items-center gap-3 rounded-xl border border-divider bg-white px-4 py-3"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-ink">
                                        {entry.section.title.trim() || 'Untitled section'}
                                    </p>
                                    <p className="text-xs text-muted">
                                        {kind === 'slides'
                                            ? plural(entry.section.slideIds.length, 'slide')
                                            : plural(entry.section.points.length, 'key point')}{' '}
                                        · was section {entry.index + 1}
                                    </p>
                                </div>
                                <RestoreButton onClick={() => onRestoreSection(entry)} />
                            </li>
                        ))}
                    </ul>
                </>
            )}

            {removed.slides.length > 0 && (
                <>
                    <p className="mt-4 text-xs font-semibold text-ink">Slides</p>
                    <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
                        {removed.slides.map((entry) => {
                            const slide = slides[entry.slideId];
                            const from = sectionName(entry.sectionId);
                            return (
                                <li
                                    key={entry.slideId}
                                    className="flex flex-col justify-between gap-2 rounded-lg border border-divider bg-canvas p-2"
                                >
                                    <span className="line-clamp-2 text-[11px] font-semibold text-ink">
                                        {slide.number}. {slide.title}
                                    </span>
                                    <span className="text-[10px] text-muted">
                                        {from ? `From ${from}` : 'Its section was removed too'}
                                    </span>
                                    <RestoreButton onClick={() => onRestoreSlide(entry)} />
                                </li>
                            );
                        })}
                    </ul>
                </>
            )}
        </div>
    );
}

function RestoreButton({ onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-full border border-line bg-white px-3 text-xs font-semibold text-brand hover:bg-canvas"
        >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            Restore
        </button>
    );
}

function plural(count, word) {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
}