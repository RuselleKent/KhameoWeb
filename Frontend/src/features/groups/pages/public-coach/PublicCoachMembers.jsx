// FRONTEND ONLY: Members tab for the Coach of a public group (/groups/:groupId/members). View only.
// The Coach only sees members who hold a slot in an activity they review. Sample data is at the bottom.
// BACKEND: replace SAMPLE_MEMBERS with those members, each with their slot in the activity and feedback status.

import { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';

// How each feedback state reads in the table.
const FEEDBACK_LABELS = { given: 'Given', toGive: 'To give', none: '—' };

/** Members with a slot in the Coach's activity, their slot and whether feedback is done. */
export default function PublicCoachMembers() {
    const { setPageCrumb } = useOutletContext();

    // The route's crumb says "Members & hosts" (the private-group tab); this tab is just "Members".
    useEffect(() => {
        setPageCrumb('Members');
        return () => setPageCrumb(null);
    }, [setPageCrumb]);

    return (
        <div className="space-y-4">
            <p className="rounded-xl bg-canvas px-4 py-3 text-xs text-ink">
                View only. You see members who hold a slot in an activity you review. Public groups have no scores, only
                your text feedback.
            </p>

            <Panel>
                <table className="w-full text-left text-sm">
                    <thead className="text-xs text-muted">
                        <tr>
                            <th className="py-2.5 font-normal">Member</th>
                            <th className="w-48 py-2.5 font-normal">{SAMPLE_ACTIVITY}</th>
                            <th className="w-24 py-2.5 font-normal">Feedback</th>
                        </tr>
                    </thead>
                    <tbody>
                        {SAMPLE_MEMBERS.map((member) => (
                            <tr key={member.name} className="border-t border-divider">
                                <td className="py-3 text-ink">{member.name}</td>
                                <td className="py-3 text-xs text-ink">
                                    Slot #{member.slot} · {member.slotStatus}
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
            </Panel>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// `feedback`: 'given', 'toGive' (submitted, waiting for you) or 'none' (nothing submitted yet).
// ---------------------------------------------------------------------------

const SAMPLE_ACTIVITY = 'Storytelling Night';

const SAMPLE_MEMBERS = [
    { name: 'Lisa Gonzales', slot: 1, slotStatus: 'submitted', feedback: 'given' },
    { name: 'Mark Lim', slot: 2, slotStatus: 'submitted', feedback: 'given' },
    { name: 'Jane Cruz', slot: 7, slotStatus: 'to review', feedback: 'toGive' },
    { name: 'Gab Alonzo', slot: 3, slotStatus: 'submitted', feedback: 'given' },
    { name: 'Carlo Uy', slot: 9, slotStatus: 'draft', feedback: 'none' },
];