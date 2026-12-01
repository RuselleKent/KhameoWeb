// FRONTEND ONLY: no backend yet. "Showing 1–10 of 18 sessions", page size, and page buttons.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { PAGE_SIZES } from '../useLibraryParams';

export default function Pagination({ page, perPage, total, onPage, onPerPage }) {
    const pages = Math.max(1, Math.ceil(total / perPage));
    const from = (page - 1) * perPage + 1;
    const to = Math.min(page * perPage, total);

    return (
        <div className="mt-3 flex items-center justify-between text-xs">
            <p className="text-muted">
                Showing {from}–{to} of {total} sessions
            </p>
            <div className="flex items-center gap-2">
                <select
                    aria-label="Sessions per page"
                    value={perPage}
                    onChange={(event) => onPerPage(Number(event.target.value))}
                    className="h-9 rounded-xl border border-divider bg-white px-3 font-semibold text-ink"
                >
                    {PAGE_SIZES.map((size) => (
                        <option key={size} value={size}>
                            {size} per page
                        </option>
                    ))}
                </select>
                <PageButton label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
                    <ChevronLeft aria-hidden="true" className="size-4" />
                </PageButton>
                {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
                    <PageButton
                        key={number}
                        label={`Page ${number}`}
                        current={number === page}
                        onClick={() => onPage(number)}
                    >
                        {number}
                    </PageButton>
                ))}
                <PageButton label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}>
                    <ChevronRight aria-hidden="true" className="size-4" />
                </PageButton>
            </div>
        </div>
    );
}

function PageButton({ label, current = false, disabled = false, onClick, children }) {
    return (
        <button
            type="button"
            aria-label={label}
            aria-current={current ? 'page' : undefined}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                'grid size-9 place-items-center rounded-xl border font-semibold disabled:opacity-40',
                current
                    ? 'border-brand-dark bg-brand-dark text-white'
                    : 'border-divider bg-white text-ink hover:bg-canvas',
            )}
        >
            {children}
        </button>
    );
}