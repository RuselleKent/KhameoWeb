// FRONTEND ONLY: join requests for a public group (/groups/:groupId/members/requests).
// Sample data is at the bottom. Approve and Decline only change this screen. No backend calls.
// BACKEND: load the pending requests; Approve and Decline become API calls with the request `id`.

import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

/** People who used the invite link and are waiting. Only the Primary Host can admit them. */
export default function PublicHostJoinRequests() {
    const { groupId } = useParams();
    // FRONTEND ONLY: `{ [requestId]: 'approved' | 'declined' }` for requests answered on this screen.
    const [decisions, setDecisions] = useState({});

    const waiting = SAMPLE_REQUESTS.filter((request) => !decisions[request.id]).length;

    function decide(id, decision) {
        setDecisions((current) => ({ ...current, [id]: decision }));
    }

    return (
        <div className="space-y-4">
            <Link
                to={`/groups/${groupId}/members`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
            >
                <ChevronLeft aria-hidden="true" className="size-3.5" />
                All members
            </Link>

            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                Members join only through your one invite link. Only you, the Primary Host, admit them. Co-Hosts and
                Coaches can't.
            </p>

            <Panel title={`Joined with your invite link · ${waiting} waiting`}>
                <table className="mt-3 w-full text-left text-sm">
                    <thead className="text-xs text-muted">
                        <tr className="border-t border-divider">
                            <th className="py-2.5 font-normal">Person</th>
                            <th className="py-2.5 font-normal">Message</th>
                            <th className="w-20 py-2.5 font-normal">Sent</th>
                            <th className="w-44 py-2.5">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {SAMPLE_REQUESTS.map((request) => (
                            <tr key={request.id} className="border-t border-divider">
                                <td className="py-3.5 text-ink">{request.name}</td>
                                <td className="py-3.5 text-xs text-muted">{request.message || '—'}</td>
                                <td className="py-3.5 text-xs text-muted">{request.sent}</td>
                                <td className="py-3.5 text-right">
                                    {decisions[request.id] ? (
                                        <Pill tone={decisions[request.id] === 'approved' ? 'success' : 'neutral'}>
                                            {decisions[request.id] === 'approved' ? 'Approved' : 'Declined'}
                                        </Pill>
                                    ) : (
                                        <span className="inline-flex gap-2">
                                            <Button
                                                variant="neutral"
                                                size="sm"
                                                aria-label={`Decline ${request.name}`}
                                                onClick={() => decide(request.id, 'declined')}
                                            >
                                                Decline
                                            </Button>
                                            <Button
                                                size="sm"
                                                aria-label={`Approve ${request.name}`}
                                                onClick={() => decide(request.id, 'approved')}
                                            >
                                                Approve
                                            </Button>
                                        </span>
                                    )}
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
// `message` is optional (empty shows a dash).
// ---------------------------------------------------------------------------

const SAMPLE_REQUESTS = [
    { id: 'req-1', name: 'Carla Diaz', message: 'I want stage time before my thesis defense.', sent: '1h' },
    { id: 'req-2', name: 'Ben Uy', message: 'Friend of Gab, joining for Storytelling Night.', sent: '3h' },
    { id: 'req-3', name: 'Joy Reyes', message: 'First time joining an open mic!', sent: '5h' },
    { id: 'req-4', name: 'Arvin Sy', message: '', sent: '1d' },
    { id: 'req-5', name: 'Lea Dizon', message: 'Practicing for job interviews.', sent: '1d' },
];