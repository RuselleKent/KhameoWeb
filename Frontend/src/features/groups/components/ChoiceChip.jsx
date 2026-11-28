// FRONTEND ONLY: pill-shaped option button. No backend calls.

import { cn } from '../../../lib/utils';

/** <ChoiceChip selected={value === 5} onClick={() => setValue(5)}>5 min</ChoiceChip> */
export default function ChoiceChip({ selected, onClick, className, children }) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            className={cn(
                'h-9 rounded-full border px-4 text-sm font-semibold transition-colors',
                selected ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-canvas',
                className,
            )}
        >
            {children}
        </button>
    );
}