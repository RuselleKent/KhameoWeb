// FRONTEND ONLY: Overview page for a Co-Host (/groups/:groupId). Sample data is at the bottom. No backend calls.

import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';

/**
 * A Co-Host's first page: what the Primary Host lets them do, their numbers,
 * what needs their attention, and the group's announcements.
 */
export default function CoHostDashboard() {
    return (
        <div className="space-y-4">
            <Panel title="Your permissions" subtitle="Set by the Primary Host. Ask them to change these.">
                <ul className="mt-3 flex flex-wrap gap-2">
                    {SAMPLE_PERMISSIONS.map((permission) => (
                        <li
                            key={permission.label}
                            className={cn(
                                'rounded-full px-2.5 py-1 text-xs font-semibold',
                                permission.allowed ? 'bg-success-soft text-success' : 'bg-canvas text-muted',
                            )}
                        >
                            {permission.allowed ? permission.label : `Not allowed · ${permission.label}`}
                        </li>
                    ))}
                </ul>
            </Panel>

            <div className="grid grid-cols-4 gap-4">
                {SAMPLE_STATS.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-[1.6fr_1fr] items-start gap-4">
                <Panel title="Needs your attention" subtitle="Only what your permissions allow.">
                    <ul className="mt-3">
                        {SAMPLE_ATTENTION.map((item) => (
                            <li
                                key={item.id}
                                className="grid grid-cols-[1fr_200px_auto] items-center gap-4 border-t border-divider py-3"
                            >
                                <span className="text-sm text-ink">{item.label}</span>
                                <span className="text-xs text-muted">{item.status}</span>
                                {/* Relative link to the tab that handles it, e.g. /groups/:groupId/members */}
                                <Button to={item.to} variant="neutral" size="sm">
                                    {item.action}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </Panel>

                <Panel title="Announcements" subtitle="Private group: announcements only.">
                    <ul className="mt-3 space-y-3">
                        {SAMPLE_ANNOUNCEMENTS.map((announcement) => (
                            <li key={announcement.id}>
                                <p className="text-xs text-muted">
                                    {announcement.author} · {announcement.when}
                                </p>
                                <p className="mt-0.5 text-sm text-ink">{announcement.text}</p>
                            </li>
                        ))}
                    </ul>
                    <Button to="announcements" variant="ghostBrand" size="sm" className="mt-4 bg-brand-soft">
                        Post an announcement
                    </Button>
                </Panel>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

// What the Primary Host allows this Co-Host to do.
const SAMPLE_PERMISSIONS = [
    { label: 'Approve join requests · your Units', allowed: true },
    { label: 'Post announcements', allowed: true },
    { label: 'Create activities · published right away', allowed: true },
    { label: 'View your Units · BSIT 4-A, BSCS 4-B', allowed: true },
    { label: 'View submissions in your Units', allowed: true },
    { label: 'Change roles', allowed: false },
    { label: 'Create or close Units', allowed: false },
    { label: 'Publish leaderboards', allowed: false },
    { label: 'Group settings', allowed: false },
];

const SAMPLE_STATS = [
    { label: 'Join requests', value: 2, note: 'Joined with Unit codes', highlight: true },
    { label: 'Coach activities to approve', value: 1, note: 'Practice question round 2 · from your Coach' },
    { label: 'Due next', value: 'Nov 4', note: 'Practice question round' },
    { label: 'Your Units', value: 22, note: 'BSIT 4-A · BSCS 4-B' },
];

const SAMPLE_ATTENTION = [
    {
        id: 'join-requests',
        label: 'Join requests · BSIT 4-A and BSCS 4-B',
        status: '2 waiting',
        action: 'Review',
        to: 'members',
    },
    {
        id: 'coach-activity',
        label: 'Practice question round 2 · from your Coach',
        status: 'Practice question round 2 · from your Coach',
        action: 'Review',
        to: 'activities',
    },
    {
        id: 'evaluate',
        label: "Solution pitch · Jane Cruz's submission needs evaluating",
        status: 'Open for your assigned units',
        action: 'Evaluate',
        to: 'activities',
    },
];

const SAMPLE_ANNOUNCEMENTS = [
    {
        id: 1,
        author: 'Primary Host',
        when: '1d',
        text: 'Practice question round is open for all Units. Answer by Wed, Nov 4.',
    },
    {
        id: 2,
        author: 'You',
        when: '3d',
        text: 'Persuasive outline is due Oct 28. Upload your script before you record.',
    },
];