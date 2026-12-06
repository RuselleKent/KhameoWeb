// Activities (/groups/:groupId/activities) for the Primary Host and Co-Hosts of a public group: every activity
// with its slots, from getPublicActivities() in public.api.js (docs/api-public-groups.md section 1).
// "Review and publish" opens the review page; "Manage slots" and "Post to Feed" open the slot board.

import { useCallback, useState } from 'react';
import { Plus } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import MemberActivityCard from '../../components/MemberActivityCard';
import PageState from '../../components/PageState';
import Pill from '../../components/Pill';
import { hostCard } from '../../components/publicActivityCards';
import { getPublicActivities } from '../../public.api';

// Filter chips. `id` matches each card's `category`.
const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'publishing', label: 'Needs publishing' },
    { id: 'open', label: 'Open' },
    { id: 'draft', label: 'Draft' },
    { id: 'closed', label: 'Closed' },
];

export default function PublicHostActivities() {
    const { group } = useOutletContext();
    const load = useCallback(() => getPublicActivities(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the activities">
            {data && <ActivitiesView group={group} data={data} />}
        </PageState>
    );
}

function ActivitiesView({ group, data }) {
    const [filter, setFilter] = useState('all');
    const base = `/groups/${group.id}`;
        const cards = data.activities.map((activity) => hostCard(activity, base));
        const visible = cards.filter((card) => filter === 'all' || card.category === filter);

        return (
            <div className="space-y-4">
                <div className="flex items-center gap-3">
                    <h2 className="text-xl leading-tight text-ink">Activities</h2>
                    <Pill>{cards.length} activities</Pill>
                    <Button to={`${base}/activities/compose`} size="sm" className="ml-auto">
                        <Plus aria-hidden="true" className="size-4" />
                        New activity
                    </Button>
                </div>

                <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                    Each activity owns its slots. Members join an activity to take one of its slots. Only members
                    who join can see the prompt and record. An activity can open up to {data.max_slots} slots (50%
                    of the group’s {data.member_count} members).
                </p>

                <div role="group" aria-label="Filter activities" className="inline-flex gap-1 rounded-xl bg-divider/70 p-1">
                    {FILTERS.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            aria-pressed={filter === item.id}
                            onClick={() => setFilter(item.id)}
                            className={cn(
                                'h-8 rounded-lg px-3 text-xs font-semibold transition-colors',
                                filter === item.id ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink',
                            )}
                        >
                            {item.label} ·{' '}
                            {item.id === 'all' ? cards.length : cards.filter((card) => card.category === item.id).length}
                        </button>
                    ))}
                </div>

                {visible.length > 0 ? (
                    <div className="grid grid-cols-3 gap-4">
                        {visible.map((card) => (
                            <MemberActivityCard key={card.id} activity={card} />
                        ))}
                    </div>
                ) : (
                    <p className="rounded-card border border-dashed border-line bg-white px-6 py-10 text-center text-sm text-muted">
                        {cards.length ? 'No activities match this filter.' : 'No activities yet. Create one, or wait for your Coach’s.'}
                    </p>
                )}

                <p className="text-xs text-muted">
                    {group.role === 'publicCohost' && 'Co-Hosts create, publish and manage slots when the Primary Host allows it. '}
                    The Primary Host, Co-Host and Coach can all create activities. Slots per activity can’t exceed{' '}
                    {data.max_slots}.
                </p>
            </div>
        );
}
