// Members (/groups/:groupId/members) for the Coach of a public group, view only: who holds a slot in each
// activity they wrote, and whether their feedback is done. From getPublicMembers() in public.api.js.

import { useCallback, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import { getPublicMembers } from '../../public.api';

// How each feedback state reads in the table.
const FEEDBACK_LABELS = { given: 'Given', toGive: 'To give', none: '—' };

export default function PublicCoachMembers() {
    const { group, setPageCrumb } = useOutletContext();
    const load = useCallback(() => getPublicMembers(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    // The route's crumb says "Members & hosts" (the private-group tab); this tab is just "Members".
    useEffect(() => {
        setPageCrumb('Members');
        return () => setPageCrumb(null);
    }, [setPageCrumb]);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the members">
            {data && (
                <div className="space-y-4">
                    <p className="rounded-xl bg-canvas px-4 py-3 text-xs text-ink">
                        View only. You see members who hold a slot in an activity you wrote. Public groups have no scores,
                        only your text feedback.
                    </p>

                    {data.activities.length === 0 && (
                        <Panel className="py-10 text-center">
                            <p className="text-sm text-muted">Once one of your activities is published, the people who join it show here.</p>
                        </Panel>
                    )}

                    {data.activities.map((activity) => (
                        <Panel key={activity.id} title={activity.title}>
                            {activity.members.length > 0 ? (
                                <table className="mt-3 w-full text-left text-sm">
                                    <thead className="text-xs text-muted">
                                        <tr>
                                            <th className="py-2.5 font-normal">Member</th>
                                            <th className="w-48 py-2.5 font-normal">Slot</th>
                                            <th className="w-24 py-2.5 font-normal">Feedback</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activity.members.map((member) => (
                                            <tr key={member.slot} className="border-t border-divider">
                                                <td className="py-3 text-ink">{member.name}</td>
                                                <td className="py-3 text-xs text-ink">
                                                    Slot #{member.slot} · {member.slot_status}
                                                </td>
                                                <td
                                                    className={cn(
                                                        'py-3 text-xs font-semibold',
                                                        member.feedback === 'toGive' ? 'text-[#B84A0F]' : 'text-ink',
                                                    )}
                                                >
                                                    {FEEDBACK_LABELS[member.feedback]}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="mt-3 text-sm text-muted">Nobody has taken a slot yet.</p>
                            )}
                        </Panel>
                    ))}
                </div>
            )}
        </PageState>
    );
}
