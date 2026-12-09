// Members tab of a public group (/groups/:groupId/members) for the Primary Host and, with `viewOnly`, a Co-Host
// (no join requests, emails or export; Co-Hosts can't admit or change roles). Filters, sorting and pages run on
// the server: getPublicMembers() in public.api.js (docs/api-members.md section 2).

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { formatDay } from '../../../../lib/formatDate';
import { cn } from '../../../../lib/utils';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { initials, timeAgo } from '../../components/timeAgo';
import { ROLE_LABELS } from '../../groups.api';
import { getPublicMembers } from '../../public.api';

const ROLE_TABS = [
    { id: 'all', label: 'All' },
    { id: 'member', label: 'Members' },
    { id: 'coach', label: 'Coach' },
    { id: 'co_host', label: 'Co-Host' },
    { id: 'primary_host', label: 'Primary Host' },
];

const ROLE_TONES = { primary_host: 'success', co_host: 'success', coach: 'info', member: 'neutral' };
const STATUS_TONES = { Active: 'success', Waitlisted: 'warning', Inactive: 'neutral', Suspended: 'danger' };

const EMPTY_FILTERS = { search: '', status: 'all', joined: 'any', activity: 'any', sort: 'active' };

const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

/** Everyone in the group, with filters, CSV export and pages. `viewOnly`: the Co-Host's version. */
export default function PublicHostMembers({ viewOnly = false }) {
    const { group, setPageCrumb } = useOutletContext();
    const navigate = useNavigate();
    const [role, setRole] = useState('all');
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [state, setState] = useState({ key: null, data: null, error: null });
    const [exporting, setExporting] = useState(false);
    const [attempt, setAttempt] = useState(0);

    // The route's crumb says "Members & hosts" (the private-group tab); this tab is just "Members".
    useEffect(() => {
        setPageCrumb('Members');
        return () => setPageCrumb(null);
    }, [setPageCrumb]);

    const query = { role, ...filters, page, per_page: perPage };
    const key = JSON.stringify(query);

    useEffect(() => {
        let active = true;
        // Typing in search waits a moment before asking the server.
        const timer = setTimeout(() => {
            getPublicMembers(group.id, JSON.parse(key))
                .then((data) => active && setState({ key, data, error: null }))
                .catch((error) => active && setState({ key, data: null, error }));
        }, 250);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [group.id, key, attempt]);

    const data = state.data;

    function updateFilter(name, value) {
        setFilters((current) => ({ ...current, [name]: value }));
        setPage(1);
    }

    async function exportCsv() {
        setExporting(true);
        try {
            const rows = [];
            for (let next = 1; ; next += 1) {
                const batch = await getPublicMembers(group.id, { role, ...filters, page: next, per_page: 50 });
                rows.push(...batch.rows);
                if (rows.length >= batch.total || batch.rows.length === 0) break;
            }
            downloadCsv(rows);
        } finally {
            setExporting(false);
        }
    }

    const selects = [
        { key: 'status', label: 'Status', options: [['all', 'All'], ...['Active', 'Waitlisted', 'Inactive', 'Suspended'].map((item) => [item, item])] },
        {
            key: 'joined',
            label: 'Joined',
            options: [['any', 'Any time'], ...(data?.months ?? []).map((month) => [month, monthLabel.format(new Date(`${month}-01T12:00:00`))])],
        },
        { key: 'activity', label: 'Activity', options: [['any', 'Any'], ['slot', 'Has a slot'], ['none', 'No slot']] },
        { key: 'sort', label: 'Sort', options: [['active', 'Recently active'], ['name', 'Name'], ['newest', 'Newest']] },
    ];

    if (!data) {
        return <PageState loading={!state.error} error={state.error} onRetry={() => {
                    setState({ key: null, data: null, error: null });
                    setAttempt((count) => count + 1);
                }} label="the members" />;
    }

    const pageCount = Math.max(1, Math.ceil(data.total / perPage));
    const first = data.total === 0 ? 0 : (page - 1) * perPage + 1;
    const last = Math.min(page * perPage, data.total);
    const memberPath = (member) => `/groups/${group.id}/members/${member.id}`;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <h2 className="text-xl leading-tight text-ink">Members</h2>
                <Pill>{data.counts.all} members</Pill>
                {viewOnly ? (
                    <span className="ml-auto text-xs text-muted">View only · Only the Primary Host can admit members or change roles</span>
                ) : (
                    <>
                        <span className="ml-auto text-xs text-muted">You can admit members, change roles and suspend</span>
                        <Button to={`/groups/${group.id}/members/requests`} size="sm">
                            Join requests · {data.join_requests}
                        </Button>
                        <Button variant="neutral" size="sm" loading={exporting} loadingText="Exporting…" onClick={exportCsv}>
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
                        onClick={() => {
                            setRole(tab.id);
                            setPage(1);
                        }}
                        className={cn(
                            'h-8 rounded-lg px-3 text-xs font-semibold transition-colors',
                            role === tab.id ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink',
                        )}
                    >
                        {tab.label} · {data.counts[tab.id] ?? 0}
                    </button>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <label className="relative w-72">
                    <span className="sr-only">Search name{viewOnly ? '' : ' or email'}</span>
                    <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
                    <input
                        type="search"
                        value={filters.search}
                        onChange={(event) => updateFilter('search', event.target.value)}
                        placeholder={viewOnly ? 'Search name' : 'Search name or email'}
                        className="h-9 w-full rounded-lg border border-divider bg-white pr-3 pl-8 text-xs text-ink outline-none placeholder:text-ink/40 focus:border-brand"
                    />
                </label>

                {selects.map((select) => (
                    <label key={select.key} className="flex h-9 items-center gap-1 rounded-lg border border-divider bg-white pl-3 text-xs text-muted">
                        {select.label}:
                        <select
                            value={filters[select.key]}
                            onChange={(event) => updateFilter(select.key, event.target.value)}
                            className="h-full cursor-pointer rounded-lg bg-transparent pr-2 font-semibold text-ink outline-none"
                        >
                            {select.options.map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                ))}

                <button
                    type="button"
                    onClick={() => {
                        setFilters(EMPTY_FILTERS);
                        setRole('all');
                        setPage(1);
                    }}
                    className="ml-auto text-xs font-semibold text-brand hover:underline"
                >
                    Clear filters
                </button>
            </div>

            <Panel className={cn(state.key !== key && 'opacity-60')}>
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
                        {data.rows.map((member) => (
                            <tr
                                key={member.id}
                                // Clicking a row opens the member ("View ›" is the keyboard link).
                                onClick={() => navigate(memberPath(member))}
                                className="cursor-pointer border-b border-divider last:border-b-0 hover:bg-canvas/60"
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
                                            {member.email && <p className="truncate text-xs text-muted">{member.email}</p>}
                                        </div>
                                    </div>
                                </td>
                                <td className="py-2.5">
                                    <Pill tone={ROLE_TONES[member.role]}>{ROLE_LABELS[member.role]}</Pill>
                                </td>
                                <td className="py-2.5">
                                    <Pill tone={STATUS_TONES[member.status]}>{member.status}</Pill>
                                </td>
                                <td className="py-2.5 text-ink">{formatDay(member.joined_at)}</td>
                                <td className="py-2.5 text-ink">{member.activities}</td>
                                <td className="py-2.5 text-ink">{member.slot || '—'}</td>
                                <td className="py-2.5 text-ink">{timeAgo(member.last_active_at)}</td>
                                <td className="py-2.5 text-right">
                                    <Link
                                        to={memberPath(member)}
                                        onClick={(event) => event.stopPropagation()}
                                        className="text-xs font-semibold text-brand hover:underline"
                                    >
                                        View ›
                                    </Link>
                                </td>
                            </tr>
                        ))}
                        {data.rows.length === 0 && (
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
                        Showing {first}–{last} of {data.total} members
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

/** Downloads the members as a .csv file. */
function downloadCsv(rows) {
    const header = ['Name', 'Email', 'Role', 'Status', 'Joined', 'Activities', 'Current slot', 'Last active'];
    const lines = rows.map((member) =>
        [
            member.name,
            member.email,
            ROLE_LABELS[member.role],
            member.status,
            member.joined_at.slice(0, 10),
            member.activities,
            member.slot,
            member.last_active_at.slice(0, 10),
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
