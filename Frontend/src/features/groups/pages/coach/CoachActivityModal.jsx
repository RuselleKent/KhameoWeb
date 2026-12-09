// FRONTEND ONLY: details of one activity, as a Coach sees it. No backend calls.

import { useState } from 'react';
import { Lock } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import { ACTIVITY_STATES } from '../../components/activityStates';
import Modal from '../../components/Modal';
import Pill from '../../components/Pill';

// Text colour for each member status in the tables.
const STATUS_COLORS = {
    'Grade submitted': 'text-success',
    Submitted: 'text-success',
    'Not graded': 'text-[#B84A0F]',
    'In progress': 'text-[#B84A0F]',
    'Not started': 'text-muted',
};

/**
 * Opens from a card on the Coach's Activities page. What's inside depends on the activity's state:
 * - Scheduled: when it opens and locks (only the Co-Host or Primary Host can change these)
 * - Open: who has submitted, with "Remind" and "Evaluate submissions"
 * - Locked: grades so far, with "See all submissions"
 * `reviewQueueTo` is where "Evaluate submissions" and "See all submissions" go.
 */
export default function CoachActivityModal({ activity, onClose, reviewQueueTo }) {
    return (
        <Modal open={Boolean(activity)} onClose={onClose} label={activity?.title}>
            {activity && <ModalContent activity={activity} onClose={onClose} reviewQueueTo={reviewQueueTo} />}
        </Modal>
    );
}

function ModalContent({ activity, onClose, reviewQueueTo }) {
    const state = ACTIVITY_STATES[activity.state];
    const { details } = activity;
    const [reminded, setReminded] = useState(false);

    return (
        <>
            <div className="flex gap-2 pr-10">
                <Pill tone={state.tone}>{state.label}</Pill>
                <Pill>{activity.type}</Pill>
            </div>
            <h2 className="mt-3 text-2xl leading-tight text-ink">{activity.title}</h2>
            <p className="mt-1 text-xs text-muted">{details.summary}</p>

            <div className="mt-3 grid grid-cols-3 gap-2">
                {details.boxes.map((box) => (
                    <div key={box.label} className="rounded-xl bg-canvas px-3 py-2">
                        <p className="text-xs text-muted">{box.label}</p>
                        <p className="text-sm font-bold whitespace-nowrap text-ink">{box.value}</p>
                    </div>
                ))}
            </div>

            {activity.state === 'locked' ? (
                <p className="mt-3 flex gap-2 rounded-xl bg-accent-soft px-3 py-2.5 text-xs text-[#B84A0F]">
                    <Lock aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                    {details.note}
                </p>
            ) : (
                <p className="mt-3 rounded-xl bg-brand-soft px-3 py-2.5 text-xs text-brand-dark">{details.note}</p>
            )}

            {details.members && (
                <table className="mt-3 w-full text-xs">
                    <thead>
                        <tr className="border-y border-divider text-left text-muted">
                            {details.columns.map((column) => (
                                <th key={column} className="py-2 font-normal">
                                    {column}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {details.members.map((member) => (
                            <tr key={member.name} className="border-b border-divider last:border-b-0">
                                <td className="py-2 font-semibold text-ink">{member.name}</td>
                                {member.cells.map((cell, index) => (
                                    <td key={index} className={cn('py-2', STATUS_COLORS[cell] ?? 'text-ink')}>
                                        {cell}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <div className="mt-4 flex items-center gap-2">
                {/* Close sits on the right when it's the only button. */}
                <Button
                    variant="neutral"
                    size="sm"
                    onClick={onClose}
                    className={activity.state === 'scheduled' ? 'ml-auto' : 'mr-auto'}
                >
                    Close
                </Button>

                {activity.state === 'open' && (
                    <>
                        {/* FRONTEND ONLY: no reminder is sent yet. */}
                        <Button
                            variant="ghostBrand"
                            size="sm"
                            className="bg-brand-soft"
                            disabled={reminded}
                            onClick={() => setReminded(true)}
                        >
                            {reminded ? 'Reminder sent' : `Remind ${details.notYet} members`}
                        </Button>
                        <Button to={reviewQueueTo} size="sm">
                            Evaluate submissions
                        </Button>
                    </>
                )}

                {activity.state === 'locked' && (
                    <Button to={reviewQueueTo} variant="ghostBrand" size="sm" className="bg-brand-soft">
                        See all submissions
                    </Button>
                )}
            </div>
        </>
    );
}