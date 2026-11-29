// FRONTEND ONLY: Announcements page for a Co-Host (/groups/:groupId/announcements). Sample data is at the bottom.
// "Post" only adds the announcement to this screen; nothing is sent to the backend yet.

import { useState } from 'react';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';

/**
 * Write an announcement to one of your Units (or all of them), and see recent ones.
 * Members can only read announcements in a private group.
 */
export default function CoHostAnnouncements() {
    const [text, setText] = useState(SAMPLE_DRAFT);
    const [sendTo, setSendTo] = useState(AUDIENCES[0]);
    const [recent, setRecent] = useState(SAMPLE_RECENT);
    const canPost = text.trim().length > 0;

    // FRONTEND ONLY: adds it to "Recent" on this screen. Replace with the backend "post announcement" call.
    function post(event) {
        event.preventDefault();
        if (!canPost) return;
        const announcement = { id: Date.now(), author: 'You', when: 'now', audience: sendTo, text: text.trim() };
        setRecent((items) => [announcement, ...items]);
        setText('');
    }

    return (
        <div className="grid grid-cols-[1fr_320px] items-start gap-4">
            <div className="space-y-4">
                <Panel
                    title="New announcement"
                    subtitle="Members can read announcements. They can’t post in a private group."
                >
                    <form onSubmit={post}>
                        <label htmlFor="announcement" className="sr-only">
                            Announcement
                        </label>
                        <textarea
                            id="announcement"
                            rows={3}
                            value={text}
                            onChange={(event) => setText(event.target.value)}
                            placeholder="Write an announcement for your Units"
                            className="mt-3 w-full resize-none rounded-xl border border-field bg-white px-3 py-2.5 text-sm text-ink outline-none placeholder:text-ink/40 focus:border-field-filled"
                        />

                        <div className="mt-3 flex items-center gap-2">
                            <span className="mr-1 text-xs font-semibold text-ink">Send to</span>
                            {AUDIENCES.map((audience) => (
                                <button
                                    key={audience}
                                    type="button"
                                    aria-pressed={sendTo === audience}
                                    onClick={() => setSendTo(audience)}
                                    className={cn(
                                        'h-7 rounded-full px-2.5 text-xs font-semibold transition-colors',
                                        sendTo === audience ? 'bg-brand text-white' : 'bg-canvas text-ink hover:bg-divider',
                                    )}
                                >
                                    {audience}
                                </button>
                            ))}
                            <Button type="submit" size="sm" disabled={!canPost} className="ml-auto">
                                Post
                            </Button>
                        </div>
                    </form>
                </Panel>

                <Panel title="Recent">
                    <ul className="mt-3 space-y-4">
                        {recent.map((item) => (
                            <li key={item.id}>
                                <p className="text-xs text-muted">
                                    {item.author} · {item.when} · {item.audience}
                                </p>
                                <p className="mt-0.5 text-sm text-ink">{item.text}</p>
                            </li>
                        ))}
                    </ul>
                </Panel>
            </div>

            <Panel title="Seen by" subtitle={`Last announcement: ${SEEN_BY.seen} of ${SEEN_BY.total} members`} />
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

// Where a Co-Host can send: one of their Units, or all of their assigned Units.
const AUDIENCES = ['BSIT 4-A', 'BSCS 4-B', 'Assigned units'];

const SAMPLE_DRAFT = 'Reminder: Solution pitch is due Wed, Oct 28. Upload your deck before you record your attempts.';

const SEEN_BY = { seen: 26, total: 28 };

const SAMPLE_RECENT = [
    {
        id: 1,
        author: 'Primary Host',
        when: '1d',
        audience: 'All Units',
        text: 'Practice question round is open for all Units. Answer by Wed, Nov 4.',
    },
    {
        id: 2,
        author: 'You',
        when: '3d',
        audience: 'All Units',
        text: 'Persuasive outline is due Oct 28. Upload your script before you record.',
    },
];