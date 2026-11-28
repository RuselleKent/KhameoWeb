// FRONTEND ONLY: layout piece. No backend calls.

import { cn } from '../../../lib/utils';

/**
 * White box used by every dashboard page, with an optional title,
 * subtitle and something on the right of the title (like a button).
 */
export default function Panel({ title, subtitle, action, className, children }) {
    return (
        <section className={cn('rounded-card border border-divider bg-white p-5', className)}>
            {(title || action) && (
                <div className="flex items-start justify-between gap-4">
                    <div>
                        {title && <h2 className="text-base leading-tight text-ink">{title}</h2>}
                        {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
                    </div>
                    {action}
                </div>
            )}
            {children}
        </section>
    );
}