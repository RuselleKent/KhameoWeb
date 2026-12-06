// Activities (/groups/:groupId/activities) for the Coach of a public group: the activities they wrote, each with
// the next thing to do. From getPublicActivities() in public.api.js. The Primary Host or a Co-Host publishes them.

import { useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import useLoad from '../../../settings/useLoad';
import MemberActivityCard from '../../components/MemberActivityCard';
import PageState from '../../components/PageState';
import { coachCard } from '../../components/publicActivityCards';
import { getPublicActivities } from '../../public.api';

export default function PublicCoachActivities() {
    const { group } = useOutletContext();
    const load = useCallback(() => getPublicActivities(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);
    const base = `/groups/${group.id}`;

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="your activities">
            {data && (
                <div className="space-y-4">
                    <div className="flex items-center gap-3">
                        <h2 className="text-xl leading-tight text-ink">Your activities</h2>
                        <Button to={`${base}/activities/compose`} size="sm" className="ml-auto">
                            <Plus aria-hidden="true" className="size-4" />
                            New activity
                        </Button>
                    </div>

                    {data.activities.length > 0 ? (
                        <div className="grid grid-cols-3 gap-4">
                            {data.activities.map((activity) => (
                                <MemberActivityCard key={activity.id} activity={coachCard(activity, base)} />
                            ))}
                        </div>
                    ) : (
                        <p className="rounded-card border border-dashed border-line bg-white px-6 py-10 text-center text-sm text-muted">
                            You haven’t written an activity yet. Start one with New activity.
                        </p>
                    )}

                    <p className="text-xs text-muted">
                        Your activities go to the Primary Host or a Co-Host, who publish them. Feedback is text only; public
                        groups have no scores.
                    </p>
                </div>
            )}
        </PageState>
    );
}
