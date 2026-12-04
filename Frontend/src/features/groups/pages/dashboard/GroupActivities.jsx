// Activities (/groups/:groupId/activities) for the Primary Host: progress per Unit, then every activity,
// from getActivities() in activities.api.js (docs/api-activities.md section 1).

import { useCallback, useState } from 'react';
import { Search } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import { getActivities } from '../../activities.api';
import ActivityCard from '../../components/ActivityCard';
import Panel from '../../components/Panel';
import UnitCard from '../../components/UnitCard';
import { ACTIVITY_STATES, activityBar, activityDateLine, activityProgressText } from '../../components/activityStates';
import { UNIT_STATUS, namesOrDash } from '../../components/unitStatus';

const fieldClass =
    'h-10 rounded-xl border border-divider bg-white px-3 text-xs text-ink outline-none focus:border-brand';

/** Progress per Unit, then every activity with State / Unit / search filters. */
export default function GroupActivities() {
    const { group } = useOutletContext();
    const [state, setState] = useState('all');
    const [unit, setUnit] = useState('all');
    const [query, setQuery] = useState('');

    const load = useCallback(() => getActivities(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    const base = `/groups/${group.id}`;

    if (loading) {
        return <div role="status" aria-label="Loading" className="h-[420px] animate-pulse rounded-card bg-divider/60" />;
    }

    if (error) {
        return (
            <Panel className="text-center">
                <p className="text-sm font-semibold text-ink">Couldn’t load the activities.</p>
                <Button variant="secondary" size="sm" className="mt-4" onClick={reload}>
                    Try again
                </Button>
            </Panel>
        );
    }

    const activities = data.activities.filter(
        (activity) =>
            (state === 'all' || activity.state === state) &&
            (unit === 'all' || activity.units.some((item) => String(item.id) === unit)) &&
            activity.title.toLowerCase().includes(query.trim().toLowerCase()),
    );

    return (
        <>
            <h2 className="text-2xl leading-tight text-ink">Activity progress by unit</h2>
            <p className="mt-1 text-xs text-muted">Oversee every unit. Open its activities or manage its members and requests.</p>

            {data.units.length > 0 ? (
                <div className="mt-4 grid grid-cols-3 gap-4">
                    {data.units.map((item) => (
                        <UnitCard
                            key={item.id}
                            unit={{ ...item, status: UNIT_STATUS[item.status].label }}
                            statusTone={UNIT_STATUS[item.status].tone}
                            rows={[
                                ['Members', item.member_count],
                                ['Coach', namesOrDash(item.coaches)],
                                ['Completion', item.completion === null ? '—' : `${item.completion}%`],
                                ['Activities', `${item.open_activities} open`],
                            ]}
                            actions={
                                <>
                                    <Button to={`${base}/units/${item.id}`} variant="neutral" size="sm">
                                        View unit
                                    </Button>
                                    <Button size="sm" onClick={() => setUnit(String(item.id))}>
                                        View activities
                                    </Button>
                                </>
                            }
                        />
                    ))}
                </div>
            ) : (
                <p className="mt-4 rounded-card border border-dashed border-line bg-white px-6 py-8 text-center text-sm text-muted">
                    No Units yet. Create one on the Units tab, then give it activities.
                </p>
            )}

            <div className="mt-6 flex gap-2">
                <span className="grid h-10 place-items-center rounded-xl bg-accent-soft px-3.5 text-xs font-semibold text-[#B84A0F]">
                    Activities
                </span>

                <select
                    aria-label="State"
                    value={state}
                    onChange={(event) => setState(event.target.value)}
                    className={fieldClass}
                >
                    <option value="all">State: all</option>
                    {Object.entries(ACTIVITY_STATES).map(([id, item]) => (
                        <option key={id} value={id}>
                            {item.label}
                        </option>
                    ))}
                </select>

                <select
                    aria-label="Unit"
                    value={unit}
                    onChange={(event) => setUnit(event.target.value)}
                    className={fieldClass}
                >
                    <option value="all">Unit: all</option>
                    {data.units.map((item) => (
                        <option key={item.id} value={String(item.id)}>
                            {item.name}
                        </option>
                    ))}
                </select>

                <label className="relative flex-1">
                    <span className="sr-only">Search activities</span>
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                    />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search activities"
                        className={cn(fieldClass, 'w-full pl-9')}
                    />
                </label>
            </div>

            {data.activities.length === 0 ? (
                <div className="mt-4 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">No activities yet</p>
                    <p className="mt-1 text-sm text-muted">Create one and give it to one or more Units.</p>
                    <Button to={`${base}/activities/new`} size="sm" className="mt-4">
                        New activity
                    </Button>
                </div>
            ) : activities.length > 0 ? (
                <div className="mt-4 grid grid-cols-3 gap-4">
                    {activities.map((activity) => (
                        <ActivityCard
                            key={activity.id}
                            activity={{
                                ...activity,
                                ...activityBar(activity),
                                date: activityDateLine(activity),
                                subtitle: activity.units.map((item) => item.name).join(', '),
                                progressText: activityProgressText(activity),
                            }}
                            action={
                                activity.state === 'scheduled'
                                    ? { label: 'Edit', to: `${base}/activities/${activity.id}/setup` }
                                    : { label: 'View', to: `${base}/activities/${activity.id}` }
                            }
                        />
                    ))}
                </div>
            ) : (
                <p className="mt-4 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center text-sm text-muted">
                    No activities match these filters.
                </p>
            )}
        </>
    );
}
