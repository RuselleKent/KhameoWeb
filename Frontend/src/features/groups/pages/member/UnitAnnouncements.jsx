// FRONTEND ONLY: Announcements tab for a Member of a private group (/groups/:groupId/announcements).
// Sample data is at the bottom. No backend calls.

import Panel from '../../components/Panel';

/** Read-only announcements. In a private group only the Primary Host and Co-Host can post. */
export default function UnitAnnouncements() {
    return (
        <div className="grid grid-cols-[1fr_320px] items-start gap-4">
            <Panel title="Announcements" subtitle="Read only. Hosts post here.">
                <ul className="mt-3 space-y-4">
                    {SAMPLE_ANNOUNCEMENTS.map((item) => (
                        <li key={item.id}>
                            <p className="text-xs text-muted">
                                {item.author} · {item.when} · {item.audience}
                            </p>
                            <p className="mt-0.5 text-sm text-ink">{item.text}</p>
                        </li>
                    ))}
                </ul>
            </Panel>

            <Panel title="Private group" subtitle="Only the Primary Host and Co-Host can post. Members can read." />
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_ANNOUNCEMENTS = [
    {
        id: 1,
        author: 'Co-Host',
        when: '2h',
        audience: 'BSIT 4-A',
        text: 'Reminder: Solution pitch is due Wed, Oct 28. Upload your deck before you record your attempts.',
    },
    {
        id: 2,
        author: 'Primary Host',
        when: '1d',
        audience: 'All Units',
        text: 'Practice question round is open for all Units. Answer by Wed, Nov 4.',
    },
];