// FRONTEND ONLY: one activity card. No backend calls.

import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import { ACTIVITY_STATES } from './activityStates';
import Pill from './Pill';

/**
 * Activity card: state and type, date, title, a subtitle (audience or evaluator),
 * a progress bar, progress text and a button (Edit while Scheduled, otherwise View).
 * `editTo` is where "Edit" goes for a Scheduled activity.
 * `onOpen` (optional) makes the button open something instead, e.g. a Coach's activity details modal.
 * `action` (optional) replaces the button entirely: { label, to, variant }, e.g. a Member's "Open" or "Results".
 */
export default function ActivityCard({ activity, editTo, onOpen, action }) {
    const state = ACTIVITY_STATES[activity.state];
    const progress = Math.round((activity.done / activity.total) * 100);
    const scheduled = activity.state === 'scheduled';

    return (
        <article
            className={cn(
                'flex flex-col rounded-card border bg-white p-4',
                activity.state === 'locked' ? 'border-accent/40' : 'border-divider',
            )}
        >
            <div className="flex items-center gap-2">
                <Pill tone={state.tone}>{state.label}</Pill>
                <Pill>{activity.type}</Pill>
                {!scheduled && <span className="ml-auto truncate text-xs text-muted">{activity.date}</span>}
            </div>
            {/* A Scheduled activity's open and lock times are long, so they get their own line. */}
            {scheduled && <p className="mt-2 text-xs text-muted">{activity.date}</p>}

            <h3 className="mt-3 text-base leading-tight text-ink">{activity.title}</h3>
            <p className="mt-1 text-xs text-muted">{activity.subtitle}</p>

            <div className="mt-3 h-1.5 rounded-full bg-divider">
                <div className={cn('h-full rounded-full', state.bar)} style={{ width: `${progress}%` }} />
            </div>

            <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                <span className="text-xs text-ink">{activity.progressText}</span>
                {action ? (
                    <Button to={action.to} variant={action.variant ?? 'neutral'} size="sm">
                        {action.label}
                    </Button>
                ) : scheduled ? (
                    <Button to={onOpen ? undefined : editTo} onClick={onOpen} variant="neutral" size="sm">
                        Edit
                    </Button>
                ) : (
                    // FRONTEND ONLY: without `onOpen`, the activity results screen isn't built yet.
                    <Button onClick={onOpen} variant="neutral" size="sm">
                        View
                    </Button>
                )}
            </div>
        </article>
    );
}