// FRONTEND ONLY: Announcements page (/groups/:groupId/announcements). Publish, Pin and Remove only change this screen.
// Nothing is sent to the backend yet.

import { useState } from 'react';
import { CircleAlert, Pin } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { useAuth } from '../../../../hooks/useAuth';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

/** Write and manage the group's announcements (pinned first, then newest). */
export default function GroupAnnouncements() {
    const { user } = useAuth();
    const [posts, setPosts] = useState(SAMPLE_ANNOUNCEMENTS);
    const [draft, setDraft] = useState('');
    const [pinDraft, setPinDraft] = useState(false);

    const sortedPosts = [...posts].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.id - a.id);

    function publish() {
        // FRONTEND ONLY: adds the post on this screen only.
        const author = `${user.display_name ?? user.name} (Host)`;
        setPosts((current) => [...current, { id: Date.now(), author, text: draft.trim(), pinned: pinDraft }]);
        setDraft('');
        setPinDraft(false);
    }

    function togglePin(id) {
        setPosts((current) => current.map((post) => (post.id === id ? { ...post, pinned: !post.pinned } : post)));
    }

    function remove(id) {
        setPosts((current) => current.filter((post) => post.id !== id));
    }

    return (
        <div className="grid grid-cols-[1fr_400px] items-start gap-4">
            <div className="flex flex-col gap-4">
                <Panel title="New announcement" subtitle="Posts to all members. Edits are logged.">
                    <textarea
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        placeholder="Write an announcement"
                        aria-label="New announcement"
                        rows={3}
                        className="mt-4 w-full resize-none rounded-xl border border-divider px-3 py-2.5 text-sm text-ink outline-none placeholder:text-ink/40 focus:border-brand"
                    />
                    <div className="mt-3 flex items-center gap-4">
                        <Button variant="accent" size="sm" disabled={!draft.trim()} onClick={publish}>
                            Publish
                        </Button>
                        <button
                            type="button"
                            aria-pressed={pinDraft}
                            onClick={() => setPinDraft((value) => !value)}
                            className={cn(
                                'flex items-center gap-1.5 text-xs',
                                pinDraft ? 'font-semibold text-brand' : 'text-muted hover:text-ink',
                            )}
                        >
                            <Pin aria-hidden="true" className="size-3.5" />
                            Pin to top
                        </button>
                    </div>
                </Panel>

                <Panel title="Posted announcements" subtitle="Pinned first, then newest.">
                    {sortedPosts.length > 0 ? (
                        <ul className="mt-3">
                            {sortedPosts.map((post) => (
                                <li
                                    key={post.id}
                                    className="flex items-start justify-between gap-4 border-t border-divider py-3"
                                >
                                    <div>
                                        <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                                            {post.author}
                                            {post.pinned && <Pill tone="success">Pinned</Pill>}
                                        </p>
                                        <p className="mt-1 text-sm text-ink">{post.text}</p>
                                    </div>
                                    <div className="flex shrink-0 gap-2">
                                        <Button variant="neutral" size="sm" onClick={() => togglePin(post.id)}>
                                            {post.pinned ? 'Unpin' : 'Pin'}
                                        </Button>
                                        {/* FRONTEND ONLY: locking isn't built yet. */}
                                        <Button variant="neutral" size="sm">
                                            Lock
                                        </Button>
                                        <button
                                            type="button"
                                            onClick={() => remove(post.id)}
                                            className="h-9 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-danger hover:bg-canvas"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-muted">No announcements yet.</p>
                    )}
                </Panel>
            </div>

            <Panel title="Empty and off states">
                <p className="mt-4 text-center text-sm text-muted">
                    No announcements yet. Only Hosts and Co-Hosts can post here.
                </p>
                <Notice className="mt-5 bg-accent-soft text-[#B84A0F]" title="Discussion is turned off">
                    Members see announcements only.
                </Notice>
                <Notice className="mt-3 bg-divider/60 text-ink" title="Private groups use announcements only">
                    No member posts or reactions.
                </Notice>
            </Panel>
        </div>
    );
}

/** Small coloured note with an icon and a bold first line. */
function Notice({ title, className, children }) {
    return (
        <div className={cn('flex gap-2.5 rounded-xl px-3.5 py-3 text-xs', className)}>
            <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
            <div>
                <p className="font-semibold">{title}</p>
                <p className="mt-0.5">{children}</p>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_ANNOUNCEMENTS = [{ id: 1, author: 'Jane Cruz (Host)', text: 'Final speeches are recorded Oct 31.', pinned: true }];