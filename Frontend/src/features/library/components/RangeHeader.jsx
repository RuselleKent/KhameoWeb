// FRONTEND ONLY: no backend yet. The bar above the Week and Month views: title, note, and ‹ Today ›.

import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function RangeHeader({ title, note, unit, onMove, onToday }) {
    return (
        <div className="flex items-center justify-between rounded-card border border-divider bg-white px-4 py-3">
            <p className="text-sm">
                <span className="font-semibold text-ink">{title}</span>
                {note && <span className="ml-2 text-xs text-muted">{note}</span>}
            </p>
            <div className="flex items-center gap-1.5">
                <ArrowButton label={`Previous ${unit}`} onClick={() => onMove(-1)}>
                    <ChevronLeft aria-hidden="true" className="size-4" />
                </ArrowButton>
                <button
                    type="button"
                    onClick={onToday}
                    className="h-8 rounded-lg border border-divider px-3 text-xs font-semibold text-ink hover:bg-canvas"
                >
                    Today
                </button>
                <ArrowButton label={`Next ${unit}`} onClick={() => onMove(1)}>
                    <ChevronRight aria-hidden="true" className="size-4" />
                </ArrowButton>
            </div>
        </div>
    );
}

function ArrowButton({ label, onClick, children }) {
    return (
        <button
            type="button"
            aria-label={label}
            onClick={onClick}
            className="grid size-8 place-items-center rounded-lg border border-divider text-ink hover:bg-canvas"
        >
            {children}
        </button>
    );
}