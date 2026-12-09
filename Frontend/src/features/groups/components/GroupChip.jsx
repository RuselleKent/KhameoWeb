// Small rounded label on group cards.

import { cn } from '../../../lib/utils';

/** `highlight` is used for the user's role or a pending request. */
export default function GroupChip({ highlight = false, className, children }) {
    return (
        <span
            className={cn(
                'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                highlight ? 'bg-brand-soft text-brand' : 'bg-canvas text-muted',
                className,
            )}
        >
            {children}
        </span>
    );
}
