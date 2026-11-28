// FRONTEND ONLY: Members & hosts page (/groups/:groupId/members). Copy link works; Decline only hides the row here.
// Nothing is sent to the backend yet.

import { useState } from 'react';
import Button from '../../../../components/ui/Button';
import Panel from '../../components/Panel';

/** The staff invite link, staff join requests, and the two kinds of invites. */
export default function MembersAndHosts() {
    const { staffLink, staffCode, requests, unitCodes } = SAMPLE_MEMBERS;
    const [pending, setPending] = useState(requests);
    const [copied, setCopied] = useState(false);

    async function copyLink() {
        await navigator.clipboard?.writeText(staffLink);
        setCopied(true);
    }

    function decline(id) {
        // FRONTEND ONLY: removes the row on this screen only.
        setPending((current) => current.filter((request) => request.id !== id));
    }

    return (
        <div className="grid grid-cols-[1fr_340px] items-start gap-4">
            <div className="flex flex-col gap-4">
                <Panel
                    title="Primary group link"
                    subtitle="Primary-group requests only. Assign each person a Co-Host or Coach role and at least one unit. Member requests stay inside each unit."
                >
                    <div className="mt-4 flex gap-2">
                        <input
                            readOnly
                            value={staffLink}
                            aria-label="Primary group link"
                            className="h-10 flex-1 rounded-xl border border-divider bg-white px-3 text-sm text-ink outline-none"
                        />
                        <Button size="sm" onClick={copyLink} className="h-10">
                            {copied ? 'Copied' : 'Copy link'}
                        </Button>
                    </div>
                    <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-ink">
                        Code
                        <span className="rounded-full bg-canvas px-2.5 py-0.5 text-muted">{staffCode}</span>
                    </p>
                </Panel>

                <Panel title="Primary-group requests">
                    {pending.length > 0 ? (
                        <table className="mt-3 w-full text-sm">
                            <thead>
                                <tr className="border-b border-divider text-left text-xs text-muted">
                                    <th className="py-2 font-normal">Person</th>
                                    <th className="py-2 font-normal">Asked to join as</th>
                                    <th className="py-2 font-normal">Sent</th>
                                    <th className="py-2">
                                        <span className="sr-only">Actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {pending.map((request) => (
                                    <tr key={request.id} className="border-b border-divider last:border-b-0">
                                        <td className="py-3 text-ink">
                                            {request.name} · {request.email}
                                        </td>
                                        <td className="py-3 text-ink">{request.role}</td>
                                        <td className="py-3 text-muted">{request.sent}</td>
                                        <td className="py-3">
                                            <div className="flex justify-end gap-2">
                                                <Button variant="neutral" size="sm" onClick={() => decline(request.id)}>
                                                    Decline
                                                </Button>
                                                {/* FRONTEND ONLY: no review screen yet. */}
                                                <Button size="sm">Review</Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="mt-3 text-sm text-muted">No requests right now.</p>
                    )}
                </Panel>
            </div>

            <Panel title="Two kinds of invites">
                <dl className="mt-3 text-sm">
                    <div className="flex justify-between gap-3 border-b border-divider py-3">
                        <dt className="font-semibold text-ink">Primary group link</dt>
                        <dd className="text-muted">Staff</dd>
                    </div>
                    <div className="flex justify-between gap-3 py-3">
                        <dt className="font-semibold text-ink">Unit links · {unitCodes}</dt>
                        <dd className="text-muted">Members</dd>
                    </div>
                </dl>
                <Button to="../units" relative="path" variant="neutral" size="sm">
                    Go to Units
                </Button>
            </Panel>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_MEMBERS = {
    staffLink: 'khameo.app/join/AC-2210-STAFF',
    staffCode: 'AC-2210-STAFF',
    unitCodes: 'AC-2210-4A, -4B, -SC',
    requests: [
        { id: 1, name: 'Prof. Ana Lim', email: 'ana.lim@aclc.edu.ph', role: 'Coach', sent: 'Oct 24' },
        { id: 2, name: 'Mark Javier', email: 'mark.j@aclc.edu.ph', role: 'Co-Host', sent: 'Oct 25' },
    ],
};