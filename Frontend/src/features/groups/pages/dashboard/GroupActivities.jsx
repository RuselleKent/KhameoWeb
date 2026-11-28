// FRONTEND ONLY: Activities page (/groups/:groupId/activities). Filters work on the sample data. No backend calls.

import { useState } from 'react';
import { Search } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Pill from '../../components/Pill';
import UnitCard from '../../components/UnitCard';

// Pill colour and progress bar colour for each activity state.
const STATES = {
    scheduled: { label: 'Scheduled', tone: 'info', bar: 'bg-[#3756A6]' },
    open: { label: 'Open', tone: 'success', bar: 'bg-[#4E9F84]' },
    locked: { label: 'Locked', tone: 'warning', bar: 'bg-accent' },
    published: { label: 'Published', tone: 'solid', bar: 'bg-brand' },
};

const fieldClass =
    'h-10 rounded-xl border border-divider bg-white px-3 text-xs text-ink outline-none focus:border-brand';

/** Progress per Unit, then every activity with State / Unit / search filters. */
export default function GroupActivities() {
    const [state, setState] = useState('all');
    const [unit, setUnit] = useState('all');
    const [query, setQuery] = useState('');

    const activities = ACTIVITIES.filter(
        (activity) =>
            (state === 'all' || activity.state === state) &&
            (unit === 'all' || activity.unitIds.includes(unit)) &&
            activity.title.toLowerCase().includes(query.trim().toLowerCase()),
    );

    return (
        <>
            <h2 className="text-2xl leading-tight text-ink">Activity progress by unit</h2>
            <p className="mt-1 text-xs text-muted">Oversee every unit. Open its activities or manage its members and requests.</p>

            <div className="mt-4 grid grid-cols-3 gap-4">
                {UNITS.map((item) => (
                    <UnitCard
                        key={item.id}
                        unit={item}
                        rows={[
                            ['Members', item.memberCount],
                            ['Coach', item.coach],
                            ['Completion', `${item.completion}%`],
                            ['Activities', `${item.openActivities} open`],
                        ]}
                        actions={
                            <>
                                {/* FRONTEND ONLY: no Unit screen yet. */}
                                <Button variant="neutral" size="sm">
                                    View unit
                                </Button>
                                <Button size="sm" onClick={() => setUnit(item.id)}>
                                    View activities
                                </Button>
                            </>
                        }
                    />
                ))}
            </div>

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
                    {Object.entries(STATES).map(([id, item]) => (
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
                    {UNITS.map((item) => (
                        <option key={item.id} value={item.id}>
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

            {activities.length > 0 ? (
                <div className="mt-4 grid grid-cols-3 gap-4">
                    {activities.map((activity) => (
                        <ActivityCard key={activity.id} activity={activity} />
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

/** One activity: state and type, date, title, progress bar and its button. */
function ActivityCard({ activity }) {
    const state = STATES[activity.state];
    const progress = Math.round((activity.done / activity.total) * 100);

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
                <span className="ml-auto truncate text-xs text-muted">{activity.date}</span>
            </div>

            <h3 className="mt-3 text-base leading-tight text-ink">{activity.title}</h3>
            <p className="mt-1 text-xs text-muted">{activity.audience}</p>

            <div className="mt-3 h-1.5 rounded-full bg-divider">
                <div className={cn('h-full rounded-full', state.bar)} style={{ width: `${progress}%` }} />
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs text-ink">{activity.progressText}</span>
                {/* FRONTEND ONLY: no activity screens yet. */}
                <Button variant="neutral" size="sm">
                    {activity.state === 'scheduled' ? 'Edit' : 'View'}
                </Button>
            </div>
        </article>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const UNITS = [
    {
        id: 'bsit-4a',
        name: 'BSIT 4-A',
        code: 'AC-2210-4A',
        status: 'Published',
        memberCount: 12,
        coach: 'Rina Villanueva',
        coHost: 'Alex Reyes',
        openActivities: 2,
        completion: 88,
    },
    {
        id: 'bscs-4b',
        name: 'BSCS 4-B',
        code: 'AC-2210-4B',
        status: 'Published',
        memberCount: 10,
        coach: 'Marco Dela Cruz',
        coHost: 'Alex Reyes',
        openActivities: 2,
        completion: 81,
    },
    {
        id: 'speech-club',
        name: 'Speech Club Officers',
        code: 'AC-2210-SC',
        ongoing: true,
        status: 'Published',
        memberCount: 6,
        coach: 'Rina Villanueva',
        coHost: null,
        openActivities: 1,
        completion: 92,
    },
];

const ALL_UNIT_IDS = UNITS.map((unit) => unit.id);

const ACTIVITIES = [
    {
        id: 1,
        title: 'Persuasive speech · Round 2',
        state: 'scheduled',
        type: 'Guided · Memorized',
        date: 'Opens Nov 9, 7:00 AM · locks Nov 13, 11:59 PM',
        audience: 'All Units · Coaches of each Unit',
        unitIds: ALL_UNIT_IDS,
        done: 0,
        total: 22,
        progressText: 'Not open yet · 22 members',
    },
    {
        id: 2,
        title: 'Solution pitch',
        state: 'locked',
        type: 'Guided · Visual',
        date: 'Closed Oct 28',
        audience: 'BSIT 4-A · evaluated by Coach Rina',
        unitIds: ['bsit-4a'],
        done: 11,
        total: 12,
        progressText: '11 of 12 finalized',
    },
    {
        id: 3,
        title: 'Persuasive outline',
        state: 'open',
        type: 'Guided · Memorized',
        date: 'Due Oct 28',
        audience: 'All Units · Coaches of each Unit',
        unitIds: ALL_UNIT_IDS,
        done: 14,
        total: 28,
        progressText: '14 of 28 submitted',
    },
    {
        id: 4,
        title: 'Practice question round',
        state: 'open',
        type: 'Practice question',
        date: 'Due Nov 4',
        audience: 'All Units · Coach Marco and Coach Rina',
        unitIds: ALL_UNIT_IDS,
        done: 6,
        total: 28,
        progressText: '6 of 28 submitted',
    },
    {
        id: 5,
        title: 'Final speech',
        state: 'open',
        type: 'Guided · Memorized',
        date: 'Due Oct 31',
        audience: 'All Units · created by you',
        unitIds: ALL_UNIT_IDS,
        done: 3,
        total: 28,
        progressText: '3 of 28 submitted',
    },
    {
        id: 6,
        title: 'Informative speech',
        state: 'published',
        type: 'Guided · Visual',
        date: 'Oct 21',
        audience: 'All Units · Unit leaderboards published',
        unitIds: ALL_UNIT_IDS,
        done: 24,
        total: 28,
        progressText: '24 of 28 · results out',
    },
];