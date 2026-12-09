// FRONTEND ONLY: layout piece. The white box every Analytics card sits in (Figma: 18px radius, soft shadow).

import { cn } from '../../../lib/utils';

/** <AnalyticsCard className="flex flex-col gap-3">…</AnalyticsCard>. Pass `as` to change the element. */
export default function AnalyticsCard({ as: Component = 'section', className, children, ...props }) {
    return (
        <Component
            className={cn('rounded-card bg-white p-5 shadow-[0_4px_12px_rgba(18,31,28,0.05)]', className)}
            {...props}
        >
            {children}
        </Component>
    );
}

/** Card heading: Cal Sans 18px. */
export function CardTitle({ children }) {
    return <h2 className="text-lg leading-tight text-ink">{children}</h2>;
}

/** Grey line under a card heading. */
export function CardNote({ children, className }) {
    return <p className={cn('text-xs text-muted', className)}>{children}</p>;
}
