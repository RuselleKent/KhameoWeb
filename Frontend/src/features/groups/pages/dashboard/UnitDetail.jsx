// FRONTEND ONLY: one Unit's page (/groups/:groupId/units/:unitId). Sample data is at the bottom.
// Approve, Decline, Remove and Close Unit only change this screen; nothing is sent to the backend yet.

import { useEffect, useState } from 'react';
import { useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import ActivityCard from '../../components/ActivityCard';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

const VIEWS = ['members', 'activities', 'leaderboard'];

// "Active" activities are the ones members are working on or staff are grading (shown as "Activities · 3").
const ACTIVE_STATES = ['open', 'locked'];

/** A Unit: its details, join requests, members, staff, activities and leaderboard. */
export default function UnitDetail() {
    const { groupId, unitId } = useParams();
    const [searchParams] = useSearchParams();
    const { setPageCrumb } = useOutletContext();
    const unit = SAMPLE_UNITS[unitId];

    // Show "Units / BSIT 4-A" in the breadcrumb while this page is open.
    useEffect(() => {
        setPageCrumb(`Units / ${unit?.name ?? 'Unit'}`);
        return () => setPageCrumb(null);
    }, [unit, setPageCrumb]);

    if (!unit) {
        return (
            <Panel className="py-12 text-center">
                <p className="text-sm text-muted">This Unit’s page isn’t built yet. Only BSIT 4-A has sample data.</p>
                <Button to=".." relative="path" variant="secondary" size="sm" className="mt-4">
                    Back to Units
                </Button>
            </Panel>
        );
    }

    return (
        <UnitView
            unit={unit}
            initialView={VIEWS.includes(searchParams.get('view')) ? searchParams.get('view') : 'members'}
            newActivityTo={`/groups/${groupId}/activities/new`}
        />
    );
}

/**
 * The page itself, once the Unit is found.
 * `initialView` comes from ?view= in the URL (the Activities page links to ?view=activities).
 */
function UnitView({ unit, initialView, newActivityTo }) {
    const [view, setView] = useState(initialView);
    const [requests, setRequests] = useState(unit.requests);
    const [members, setMembers] = useState(unit.members);
    const [closed, setClosed] = useState(false);
    const [copied, setCopied] = useState(false);

    async function invite() {
        // FRONTEND ONLY: copies the Unit's join link; nothing is sent.
        await navigator.clipboard?.writeText(`khameo.app/join/${unit.code}`);
        setCopied(true);
    }

    function approve(request) {
        setRequests((current) => current.filter((item) => item.id !== request.id));
        setMembers((current) => [...current, { id: request.id, name: request.name, joined: 'Today', done: 0, average: null }]);
    }

    function decline(id) {
        setRequests((current) => current.filter((item) => item.id !== id));
    }

    function removeMember(id) {
        setMembers((current) => current.filter((member) => member.id !== id));
    }

    const facts = [
        ['Code', unit.code],
        ['Members', members.length],
        ['Coach', unit.coach],
        ['Co-Host', unit.coHost ?? '—'],
        ['Published', unit.published],
    ];

    const viewLabels = {
        members: 'Members',
        activities: `Activities · ${unit.activities.filter((item) => ACTIVE_STATES.includes(item.state)).length}`,
        leaderboard: 'Leaderboard',
    };

    return (
        <>
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                    <h2 className="text-2xl leading-tight text-ink">{unit.name}</h2>
                    <Pill tone={closed ? 'neutral' : 'success'}>{closed ? 'Closed' : 'Published'}</Pill>
                </div>
                <div className="flex gap-2">
                    <Button size="sm" onClick={invite} disabled={closed}>
                        {copied ? 'Invite link copied' : 'Invite members'}
                    </Button>
                    <Button variant="neutral" size="sm" onClick={() => setClosed((value) => !value)}>
                        {closed ? 'Reopen Unit' : 'Close Unit'}
                    </Button>
                </div>
            </div>

            <p className="mt-3 text-xs text-muted">{unit.description}</p>

            <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
                {facts.map(([label, value]) => (
                    <div key={label}>
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="text-sm font-semibold text-ink">{value}</dd>
                    </div>
                ))}
            </dl>

            <div className="mt-4 flex gap-2">
                {VIEWS.map((item) => (
                    <button
                        key={item}
                        type="button"
                        aria-pressed={view === item}
                        onClick={() => setView(item)}
                        className={cn(
                            'h-8 rounded-full border px-3.5 text-xs font-semibold transition-colors',
                            view === item ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-canvas',
                        )}
                    >
                        {viewLabels[item]}
                    </button>
                ))}
            </div>

            <div className="mt-4 flex flex-col gap-4">
                {view === 'members' && (
                    <>
                        <JoinRequests unit={unit} requests={requests} onApprove={approve} onDecline={decline} />
                        <MemberList unit={unit} members={members} onRemove={removeMember} />
                        <StaffList staff={unit.staff} />
                    </>
                )}
                {view === 'activities' && <UnitActivities activities={unit.activities} newActivityTo={newActivityTo} />}
                {view === 'leaderboard' && <Leaderboard members={members} />}
            </div>
        </>
    );
}

/** People waiting to join this Unit with its code. */
function JoinRequests({ unit, requests, onApprove, onDecline }) {
    return (
        <Panel title={`Join requests · ${unit.name}`}>
            {requests.length > 0 ? (
                <table className="mt-3 w-full text-sm">
                    <thead>
                        <tr className="border-b border-divider text-left text-xs text-muted">
                            <th className="py-2 font-normal">Person</th>
                            <th className="py-2 font-normal">Joined with</th>
                            <th className="py-2 font-normal">Goes to Unit</th>
                            <th className="py-2 font-normal">Sent</th>
                            <th className="py-2">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {requests.map((request) => (
                            <tr key={request.id}>
                                <td className="py-3 text-ink">
                                    {request.name} · {request.email}
                                </td>
                                <td className="py-3 text-ink">Unit code {unit.code}</td>
                                <td className="py-3 text-ink">{unit.name}</td>
                                <td className="py-3 text-muted">{request.sent}</td>
                                <td className="py-3">
                                    <div className="flex justify-end gap-2">
                                        <Button variant="neutral" size="sm" onClick={() => onDecline(request.id)}>
                                            Decline
                                        </Button>
                                        <Button size="sm" onClick={() => onApprove(request)}>
                                            Approve
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p className="mt-3 text-sm text-muted">No join requests right now.</p>
            )}
        </Panel>
    );
}

/** Everyone in the Unit, with progress and average. */
function MemberList({ unit, members, onRemove }) {
    return (
        <Panel title="Members" subtitle={`Everyone who joined with ${unit.code}.`}>
            <table className="mt-3 w-full text-sm">
                <thead>
                    <tr className="border-b border-divider text-left text-xs text-muted">
                        <th className="py-2 font-normal">Member</th>
                        <th className="py-2 font-normal">Joined</th>
                        <th className="py-2 font-normal">Done</th>
                        <th className="py-2 font-normal">Average</th>
                        <th className="py-2">
                            <span className="sr-only">Actions</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {members.map((member) => (
                        <tr key={member.id} className="border-b border-divider last:border-b-0">
                            <td className="py-3 text-ink">{member.name}</td>
                            <td className="py-3 text-muted">{member.joined}</td>
                            <td className="py-3 text-muted">
                                {member.done} of {unit.gradedActivities}
                            </td>
                            <td className="py-3 font-semibold text-ink tabular-nums">{member.average ?? '—'}</td>
                            <td className="py-3 text-right">
                                <button
                                    type="button"
                                    onClick={() => onRemove(member.id)}
                                    className="text-xs font-semibold text-brand hover:underline"
                                >
                                    Remove
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Panel>
    );
}

/** The Coach and Co-Host assigned to this Unit. */
function StaffList({ staff }) {
    return (
        <Panel title="Staff for this Unit" subtitle="Assign or change hosts before or after publication. Staff aren’t ranked.">
            <dl className="mt-3 divide-y divide-divider text-sm">
                {staff.map((person) => (
                    <div key={person.name} className="grid grid-cols-[200px_1fr] gap-4 py-2.5">
                        <dt className="font-semibold text-ink">{person.name}</dt>
                        <dd className="text-xs text-muted">{person.role}</dd>
                    </div>
                ))}
            </dl>
            {/* FRONTEND ONLY: the change staff screen isn't built yet. */}
            <Button variant="neutral" size="sm" className="mt-3">
                Change staff
            </Button>
        </Panel>
    );
}

/** This Unit's activities as cards, plus a button to assign a new one. */
function UnitActivities({ activities, newActivityTo }) {
    return (
        <>
            <div className="grid grid-cols-4 gap-4">
                {activities.map((activity) => (
                    <ActivityCard key={activity.id} activity={activity} editTo={newActivityTo} />
                ))}
            </div>
            <div className="flex justify-end">
                <Button to={newActivityTo} size="sm">
                    Assign a new activity to this unit
                </Button>
            </div>
        </>
    );
}

/** Members ranked by average. Members without a score yet aren't ranked. */
function Leaderboard({ members }) {
    const ranked = members.filter((member) => member.average !== null).sort((a, b) => b.average - a.average);

    return (
        <Panel title="Leaderboard" subtitle="Ranked by average of graded activities. Rankings are for this Unit only.">
            <ol className="mt-3 divide-y divide-divider">
                {ranked.map((member, index) => (
                    <li key={member.id} className="flex items-center gap-4 py-2.5 text-sm">
                        <span className={cn('w-6 font-semibold', index < 3 ? 'text-accent' : 'text-muted')}>{index + 1}</span>
                        <span className="flex-1 text-ink">{member.name}</span>
                        <span className="font-semibold text-ink tabular-nums">{member.average}</span>
                    </li>
                ))}
            </ol>
            <p className="mt-3 text-xs text-muted">Staff aren’t ranked. Members with no graded activity yet don’t appear.</p>
        </Panel>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// Only BSIT 4-A has sample data; the other Units show a "not built yet" note.
// ---------------------------------------------------------------------------

const SAMPLE_UNITS = {
    'bsit-4a': {
        name: 'BSIT 4-A',
        code: 'AC-2210-4A',
        coach: 'Rina Villanueva',
        coHost: 'Alex Reyes',
        published: 'Aug 12, 2026 · automatic',
        // How many activities each member could have done so far (the "Done" column).
        gradedActivities: 4,
        description: 'Speaking practice for BSIT 4-A. The Primary Host and assigned staff can manage this unit.',
        requests: [{ id: 'r1', name: 'Nina Gomez', email: 'nina.gomez@aclc.edu.ph', sent: '2h ago' }],
        members: [
            { id: 'm1', name: 'Jane Cruz', joined: 'Aug 12', done: 4, average: 80 },
            { id: 'm2', name: 'Maya Santos', joined: 'Aug 12', done: 4, average: 85 },
            { id: 'm3', name: 'Leo Tan', joined: 'Aug 13', done: 4, average: 82 },
            { id: 'm4', name: 'Carlo Dizon', joined: 'Oct 20', done: 2, average: 79 },
            { id: 'm5', name: 'Bea Lim', joined: 'Aug 12', done: 3, average: 78 },
            { id: 'm6', name: 'Nico Reyes', joined: 'Aug 14', done: 4, average: 76 },
            { id: 'm7', name: 'Ana Reyes', joined: 'Aug 12', done: 4, average: 74 },
            { id: 'm8', name: 'Joel Mercado', joined: 'Aug 15', done: 2, average: 68 },
            { id: 'm9', name: 'Kris Tan', joined: 'Aug 13', done: 4, average: 72 },
            { id: 'm10', name: 'Mia Reyes', joined: 'Aug 14', done: 4, average: 77 },
            { id: 'm11', name: 'Paolo Sy', joined: 'Aug 18', done: 3, average: 70 },
            { id: 'm12', name: 'Lara Cruz', joined: 'Sep 2', done: 1, average: null },
        ],
        staff: [
            { name: 'Rina Villanueva', role: 'Coach · reviews and finalizes' },
            { name: 'Alex Reyes', role: 'Co-Host · approves members and activities, posts, creates activities' },
        ],
        activities: [
            {
                id: 'a1',
                title: 'Persuasive speech · Round 2',
                state: 'scheduled',
                type: 'Guided · Memorized',
                date: 'Opens Nov 9, 7:00 AM · locks Nov 13, 11:59 PM',
                subtitle: 'Evaluator: Coach Rina',
                done: 0,
                total: 22,
                progressText: 'Not open yet · 22 members',
            },
            {
                id: 'a2',
                title: 'Solution pitch',
                state: 'locked',
                type: 'Guided · Visual',
                date: 'Closed Oct 28',
                subtitle: 'Evaluator: Coach Rina · your Co-Host can also evaluate',
                done: 11,
                total: 12,
                progressText: '11 of 12 finalized',
            },
            {
                id: 'a3',
                title: 'Persuasive outline',
                state: 'open',
                type: 'Guided · Memorized',
                date: 'Due Oct 28',
                subtitle: 'Evaluator: Coach Rina',
                done: 9,
                total: 12,
                progressText: '9 of 12 submitted',
            },
            {
                id: 'a4',
                title: 'Practice question round',
                state: 'open',
                type: 'Practice question',
                date: 'Due Nov 4',
                subtitle: 'Evaluator: Coach Rina',
                done: 2,
                total: 12,
                progressText: '2 of 12 submitted',
            },
            {
                id: 'a5',
                title: 'Informative speech',
                state: 'published',
                type: 'Guided · Visual',
                date: 'Oct 21',
                subtitle: 'Results and leaderboard published',
                done: 12,
                total: 12,
                progressText: '12 of 12 · results out',
            },
        ],
    },
};