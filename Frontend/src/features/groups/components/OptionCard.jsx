// FRONTEND ONLY: selectable card with a radio circle. No backend calls.

import { cn } from '../../../lib/utils';

/**
 * A card you pick one of (like a big radio button), with a title and description.
 * Anything in `children` shows under the description while the card is selected.
 */
export default function OptionCard({ selected, onSelect, title, description, className, children }) {
    return (
        <div
            className={cn(
                'rounded-xl border px-4 py-3 transition-colors',
                selected ? 'border-brand bg-brand-soft' : 'border-divider bg-white hover:border-line',
                className,
            )}
        >
            <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className="flex w-full gap-3 text-left">
                <span
                    aria-hidden="true"
                    className={cn(
                        'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2',
                        selected ? 'border-brand' : 'border-line',
                    )}
                >
                    {selected && <span className="size-2 rounded-full bg-brand" />}
                </span>
                <span>
                    <span className="block text-sm font-semibold text-ink">{title}</span>
                    {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
                </span>
            </button>
            {selected && children && <div className="mt-3 pl-7">{children}</div>}
        </div>
    );
}