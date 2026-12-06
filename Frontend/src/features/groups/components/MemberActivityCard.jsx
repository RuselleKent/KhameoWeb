// One activity card as a public group shows it (built by publicActivityCards.js).

import { Mic } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import Pill from './Pill';

/**
 * Card on a Member's Activities tab: icon, type, status pill, title, an optional prompt,
 * detail chips, an optional slots bar, then a footer note and one button.
 *
 * activity = {
 *   title, type, status: { label, tone }, prompt?, chips: [],
 *   slots?: { taken, total, label, closed? },   // bar turns red when it's full, grey when `closed`
 *   footer, action: { label, variant?, disabled?, to? },   // `to` makes the button a link
 * }
 */
export default function MemberActivityCard({ activity, onAction }) {
    const { slots, action } = activity;
    const full = slots && !slots.closed && slots.total > 0 && slots.taken >= slots.total;
    const percent = slots?.total ? Math.min(100, Math.round((slots.taken / slots.total) * 100)) : 0;

    return (
        <article className="flex flex-col rounded-card border border-divider bg-white p-4">
            <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                    <Mic aria-hidden="true" className="size-4" />
                </span>
                <p className="min-w-0 flex-1 pt-2 text-xs text-muted">{activity.type}</p>
                <Pill tone={activity.status.tone}>{activity.status.label}</Pill>
            </div>

            <h3 className="mt-3 text-base leading-tight text-ink">{activity.title}</h3>
            {activity.prompt && <p className="mt-1 text-xs leading-5 text-muted italic">{activity.prompt}</p>}

            <ul className="mt-3 flex flex-wrap gap-1.5">
                {activity.chips.map((chip) => (
                    <li key={chip} className="rounded-full bg-canvas px-2.5 py-0.5 text-xs text-muted">
                        {chip}
                    </li>
                ))}
            </ul>

            {slots && (
                <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-muted">Slots</span>
                        <span className={cn('font-semibold', full ? 'text-danger' : 'text-ink')}>{slots.label}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-divider">
                        <div
                            className={cn(
                                'h-full rounded-full',
                                full && 'bg-danger',
                                slots.closed && 'bg-muted',
                                !full && !slots.closed && 'bg-brand',
                            )}
                            style={{ width: `${percent}%` }}
                        />
                    </div>
                </div>
            )}

            {/* mt-auto keeps the footers of cards in one row lined up. */}
            <div className="mt-auto pt-4">
                <div className="flex items-center justify-between gap-3 border-t border-divider pt-3">
                    <p className="min-w-0 text-xs text-muted">{activity.footer}</p>
                    <Button
                        variant={action.variant ?? 'secondary'}
                        size="sm"
                        to={action.to}
                        disabled={action.disabled}
                        onClick={onAction}
                    >
                        {action.label}
                    </Button>
                </div>
            </div>
        </article>
    );
}