// FRONTEND ONLY: Members tab of a public group (/groups/:groupId/members), for the Primary Host
// and, with `viewOnly`, for a Co-Host (no join requests or export; the Co-Host can't admit or change roles).
// Sample data is at the bottom.
// BACKEND: `query` below holds everything the members endpoint needs (role, search, filters, sort, page, perPage).
// Send it as query parameters and replace `filterSample(...)` with the rows and total from the response.

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { useAuth } from '../../../../hooks/useAuth';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

const ROLE_TABS = [
    { id: 'all', label: 'All' },
    { id: 'Member', label: 'Members' },
    { id: 'Coach', label: 'Coach' },
    { id: 'Co-Host', label: 'Co-Host' },
    { id: 'Primary Host', label: 'Primary Host' },
];

const ROLE_TONES = { 'Primary Host': 'success', 'Co-Host': 'success', Coach: 'info', Member: 'neutral' };
const STATUS_TONES = { Active: 'success', Waitlisted: 'warning', Inactive: 'neutral', Suspended: 'danger' };

const SELECTS = [
    { key: 'status', label: 'Status', options: ['All', 'Active', 'Waitlisted', 'Inactive', 'Suspended'] },
    { key: 'joined', label: 'Joined', options: ['Any time', 'September', 'October'] },
    { key: 'activity', label: 'Activity', options: ['Any', 'Has a slot', 'No slot'] },
    { key: 'sort', label: 'Sort', options: ['Recently active', 'Name', 'Newest'] },
];

const EMPTY_FILTERS = { search: '', status: 'All', joined: 'Any time', activity: 'Any', sort: 'Recently active' };

/** Everyone in the group, with filters, CSV export and pages. `viewOnly`: the Co-Host's read-only version. */
export default function PublicHostMembers({ viewOnly = false }) {
    const { groupId } = useParams();
    const { setPageCrumb } = useOutletContext();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [role, setRole] = useState('all');
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);

    // The route's crumb says "Members & hosts" (the private-group tab); this tab is just "Members".
    useEffect(() => {
        setPageCrumb('Members');
        return () => setPageCrumb(null);
    }, [setPageCrumb]);

    const query = { role, ...filters, page, perPage };
    const { rows: sampleRows, total } = filterSample(query);
    // Your own row (Primary Host, or Co-Host when `viewOnly`) shows your name and email.
    // BACKEND: the API can mark the signed-in user's row instead of matching on role.
    const myRole = viewOnly ? 'Co-Host' : 'Primary Host';
    const rows = sampleRows.map((member) =>
        member.role === myRole
            ? { ...member, you: true, name: user?.display_name || user?.name || 'You', email: user?.email ?? '' }
            : member,
    );
    const pageCount = Math.max(1, Math.ceil(total / perPage));
    const first = total === 0 ? 0 : (page - 1) * perPage + 1;
    const last = Math.min(page * perPage, total);

    function memberPath(member) {
        return `/groups/${groupId}/members/${member.id}`;
    }

    function updateFilter(key, value) {
        setFilters((current) => ({ ...current, [key]: value }));
        setPage(1);
    }

    function chooseRole(id) {
        setRole(id);
        setPage(1);
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <h2 className="text-xl leading-tight text-ink">Members</h2>
                <Pill>{ROLE_COUNTS.all} members</Pill>
                {viewOnly ? (
                    <span className="ml-auto text-xs text-muted">
                        View only · Only the Primary Host can admit members or change roles
                    </span>
                ) : (
                    <>
                        <span className="ml-auto text-xs text-muted">
                            You can admit members, change roles and suspend
                        </span>
                        <Button to={`/groups/${groupId}/members/requests`} size="sm">
                            Join requests · {SAMPLE_JOIN_REQUESTS}
                        </Button>
                        <Button variant="neutral" size="sm" onClick={() => downloadCsv(rows)}>
                            Export CSV
                        </Button>
                    </>
                )}
            </div>

            <div role="group" aria-label="Filter by role" className="inline-flex gap-1 rounded-xl bg-divider/70 p-1">
                {ROLE_TABS.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        aria-pressed={role === tab.id}
                        onClick={() => chooseRole(tab.id)}
                        className={cn(
                            'h-8 rounded-lg px-3 text-xs font-semibold transition-colors',
                            role === tab.id ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink',
                        )}
                    >
                        {tab.label} · {ROLE_COUNTS[tab.id]}
                    </button>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <label className="relative w-72">
                    <span className="sr-only">Search name or email</span>
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted"
                    />
                    <input
                        type="search"
                        value={filters.search}
                        onChange={(event) => updateFilter('search', event.target.value)}
                        placeholder="Search name or email"
                        className="h-9 w-full rounded-lg border border-divider bg-white pr-3 pl-8 text-xs text-ink outline-none placeholder:text-ink/40 focus:border-brand"
                    />
                </label>

                {SELECTS.map((select) => (
                    <label
                        key={select.key}
                        className="flex h-9 items-center gap-1 rounded-lg border border-divider bg-white pl-3 text-xs text-muted"
                    >
                        {select.label}:
                        <select
                            value={filters[select.key]}
                            onChange={(event) => updateFilter(select.key, event.target.value)}
                            className="h-full cursor-pointer rounded-lg bg-transparent pr-2 font-semibold text-ink outline-none"
                        >
                            {select.options.map((option) => (
                                <option key={option}>{option}</option>
                            ))}
                        </select>
                    </label>
                ))}

                <button
                    type="button"
                    onClick={() => {
                        setFilters(EMPTY_FILTERS);
                        setPage(1);
                    }}
                    className="ml-auto text-xs font-semibold text-brand hover:underline"
                >
                    Clear filters
                </button>
            </div>

            <Panel>
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-divider text-left text-xs text-muted">
                            <th className="py-2.5 font-normal">Member</th>
                            <th className="py-2.5 font-normal">Role</th>
                            <th className="py-2.5 font-normal">Status</th>
                            <th className="py-2.5 font-normal">Joined</th>
                            <th className="py-2.5 font-normal">Activities</th>
                            <th className="py-2.5 font-normal">Current slot</th>
                            <th className="py-2.5 font-normal">Last active</th>
                            <th className="py-2.5">
                                <span className="sr-only">Action</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((member) => (
                            <tr
                                key={member.order}
                                // Clicking a row opens the member ("View ›" is the keyboard link).
                                onClick={member.id ? () => navigate(memberPath(member)) : undefined}
                                className={cn(
                                    'border-b border-divider last:border-b-0',
                                    member.id && 'cursor-pointer hover:bg-canvas/60',
                                )}
                            >
                                <td className="py-2.5">
                                    <div className="flex items-center gap-3">
                                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                                            {initials(member.name)}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-ink">
                                                {member.name}
                                                {member.you && <span className="font-normal text-muted"> · you</span>}
                                            </p>
                                            <p className="truncate text-xs text-muted">{member.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="py-2.5">
                                    <Pill tone={ROLE_TONES[member.role]}>{member.role}</Pill>
                                </td>
                                <td className="py-2.5">
                                    <Pill tone={STATUS_TONES[member.status]}>{member.status}</Pill>
                                </td>
                                <td className="py-2.5 text-ink">{member.joined}</td>
                                <td className="py-2.5 text-ink">{member.activities}</td>
                                <td className="py-2.5 text-ink">{member.slot || '—'}</td>
                                <td className="py-2.5 text-ink">{member.lastActive}</td>
                                <td className="py-2.5 text-right">
                                    {member.id ? (
                                        <Link
                                            to={memberPath(member)}
                                            onClick={(event) => event.stopPropagation()}
                                            className="text-xs font-semibold text-brand hover:underline"
                                        >
                                            View ›
                                        </Link>
                                    ) : (
                                        // FRONTEND ONLY: only some sample members have a profile.
                                        <span className="text-xs text-muted">—</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={8} className="py-10 text-center text-sm text-muted">
                                    No members match these filters.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                <div className="mt-4 flex items-center gap-2 text-xs text-muted">
                    <span className="mr-auto">
                        Showing {first}–{last} of {total} members
                    </span>
                    <label className="flex h-8 items-center gap-1 rounded-lg border border-divider pl-2.5">
                        Rows per page:
                        <select
                            value={perPage}
                            onChange={(event) => {
                                setPerPage(Number(event.target.value));
                                setPage(1);
                            }}
                            className="h-full bg-transparent pr-2 font-semibold text-ink outline-none"
                        >
                            {[10, 25, 50].map((size) => (
                                <option key={size}>{size}</option>
                            ))}
                        </select>
                    </label>
                    <Pager page={page} pageCount={pageCount} onChange={setPage} />
                </div>
            </Panel>
        </div>
    );
}

/** ‹ Prev 1 2 3 … 25 Next › */
function Pager({ page, pageCount, onChange }) {
    const pages = pageNumbers(page, pageCount);

    return (
        <nav aria-label="Pages" className="flex items-center gap-1">
            <button
                type="button"
                disabled={page === 1}
                onClick={() => onChange(page - 1)}
                className="flex h-8 items-center gap-0.5 rounded-lg border border-divider px-2 font-semibold text-ink disabled:opacity-40"
            >
                <ChevronLeft aria-hidden="true" className="size-3.5" />
                Prev
            </button>
            {pages.map((number, index) =>
                number === '…' ? (
                    <span key={`gap-${index}`} className="px-1">
                        …
                    </span>
                ) : (
                    <button
                        key={number}
                        type="button"
                        aria-current={number === page ? 'page' : undefined}
                        onClick={() => onChange(number)}
                        className={cn(
                            'h-8 min-w-8 rounded-lg border px-2 font-semibold',
                            number === page ? 'border-brand bg-brand text-white' : 'border-divider text-ink',
                        )}
                    >
                        {number}
                    </button>
                ),
            )}
            <button
                type="button"
                disabled={page === pageCount}
                onClick={() => onChange(page + 1)}
                className="flex h-8 items-center gap-0.5 rounded-lg border border-divider px-2 font-semibold text-ink disabled:opacity-40"
            >
                Next
                <ChevronRight aria-hidden="true" className="size-3.5" />
            </button>
        </nav>
    );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** First, last and the pages around the current one, with "…" for the gaps: 1 2 3 … 25. */
function pageNumbers(page, pageCount) {
    const wanted = new Set([1, 2, 3, page - 1, page, page + 1, pageCount]);
    const sorted = [...wanted].filter((number) => number >= 1 && number <= pageCount).sort((a, b) => a - b);
    return sorted.flatMap((number, index) => (index > 0 && number - sorted[index - 1] > 1 ? ['…', number] : [number]));
}

function initials(name) {
    return name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

/** Downloads the rows on screen as a .csv file. BACKEND: could instead download the full list from the API. */
function downloadCsv(rows) {
    const header = ['Name', 'Email', 'Role', 'Status', 'Joined', 'Activities', 'Current slot', 'Last active'];
    const lines = rows.map((member) =>
        [
            member.name,
            member.email,
            member.role,
            member.status,
            member.joined,
            member.activities,
            member.slot,
            member.lastActive,
        ]
            .map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`)
            .join(','),
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'members.csv';
    link.click();
    URL.revokeObjectURL(link.href);
}

/**
 * FRONTEND ONLY: does on the sample what the backend will do for real, and returns the same shape
 * ({ rows, total }). There is one page of sample rows, so every page shows the same rows.
 */
function filterSample({ role, search, status, joined, activity, sort, perPage }) {
    const text = search.trim().toLowerCase();
    let rows = SAMPLE_MEMBERS.filter(
        (member) =>
            (role === 'all' || member.role === role) &&
            (status === 'All' || member.status === status) &&
            (joined === 'Any time' || member.joined.startsWith(joined.slice(0, 3))) &&
            (activity === 'Any' || (activity === 'Has a slot') === Boolean(member.slot)) &&
            (!text || `${member.name} ${member.email}`.toLowerCase().includes(text)),
    );

    if (sort === 'Name') rows = rows.toSorted((a, b) => a.name.localeCompare(b.name));
    if (sort === 'Newest') rows = rows.toSorted((a, b) => b.order - a.order);

    // With only a role chosen, show the group's real count for that role; with any other filter, count the sample.
    const onlyRole = !text && status === 'All' && joined === 'Any time' && activity === 'Any';
    const total = onlyRole ? ROLE_COUNTS[role] : rows.length;

    return { rows: rows.slice(0, perPage), total };
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

// How many members have each role in the whole group (the API should return these counts).
const ROLE_COUNTS = { all: 248, Member: 245, Coach: 1, 'Co-Host': 1, 'Primary Host': 1 };

const SAMPLE_JOIN_REQUESTS = 5;

// `order` is the join order, for "Newest". `slot` is empty when the member has no slot.
// `id` opens the member's page. FRONTEND ONLY: only 5 sample members have one;
// BACKEND: every member from the API will have an id.
// The signed-in user's row is picked by role on this screen (see `myRole`).
const SAMPLE_MEMBERS = [
    {
        order: 1,
        name: 'Paolo Cruz',
        email: 'paolo.cruz@gmail.com',
        role: 'Primary Host',
        status: 'Active',
        joined: 'Sep 1, 2026',
        activities: '5 of 5',
        slot: '',
        lastActive: '1h ago',
    },
    {
        order: 2,
        name: 'Andrea Lim',
        email: 'andrea.lim@gmail.com',
        role: 'Coach',
        status: 'Active',
        joined: 'Sep 1, 2026',
        activities: '5 of 5',
        slot: 'Creates activities',
        lastActive: '20m ago',
    },
    {
        order: 3,
        name: 'Jane Cruz',
        email: 'jane.cruz@aclc.edu.ph',
        role: 'Co-Host',
        status: 'Active',
        joined: 'Sep 3, 2026',
        activities: '4 of 5',
        slot: 'Storytelling Night · #7',
        lastActive: 'Now',
    },
    {
        order: 4,
        id: 'lisa-gonzales',
        name: 'Lisa Gonzales',
        email: 'lisa.gonzales@gmail.com',
        role: 'Member',
        status: 'Active',
        joined: 'Sep 12, 2026',
        activities: '4 of 5',
        slot: 'Storytelling Night · #1',
        lastActive: '2h ago',
    },
    {
        order: 5,
        id: 'mark-lim',
        name: 'Mark Lim',
        email: 'mark.lim@yahoo.com',
        role: 'Member',
        status: 'Active',
        joined: 'Sep 14, 2026',
        activities: '3 of 5',
        slot: 'Storytelling Night · #2',
        lastActive: '5h ago',
    },
    {
        order: 6,
        id: 'gab-alonzo',
        name: 'Gab Alonzo',
        email: 'gab.alonzo@gmail.com',
        role: 'Member',
        status: 'Active',
        joined: 'Sep 20, 2026',
        activities: '3 of 5',
        slot: 'Storytelling Night · #3',
        lastActive: 'Yesterday',
    },
    {
        order: 7,
        id: 'carla-diaz',
        name: 'Carla Diaz',
        email: 'carla.diaz@gmail.com',
        role: 'Member',
        status: 'Waitlisted',
        joined: 'Oct 2, 2026',
        activities: '1 of 5',
        slot: 'Waitlist #1 · Storytelling',
        lastActive: 'Yesterday',
    },
    {
        order: 8,
        id: 'rey-bautista',
        name: 'Rey Bautista',
        email: 'rey.b@outlook.com',
        role: 'Member',
        status: 'Inactive',
        joined: 'Oct 5, 2026',
        activities: '1 of 5',
        slot: 'Storytelling Night · #11',
        lastActive: '9 days ago',
    },
    {
        order: 9,
        name: 'Mae Torres',
        email: 'mae.torres@gmail.com',
        role: 'Member',
        status: 'Active',
        joined: 'Oct 8, 2026',
        activities: '2 of 5',
        slot: 'Lightning Talks · #4',
        lastActive: '3h ago',
    },
    {
        order: 10,
        name: 'Kim Navarro',
        email: 'kim.navarro@gmail.com',
        role: 'Member',
        status: 'Suspended',
        joined: 'Oct 11, 2026',
        activities: '0 of 5',
        slot: '',
        lastActive: 'Oct 20',
    },
];