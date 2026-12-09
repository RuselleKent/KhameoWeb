// Announcements (/groups/:groupId/announcements) for the Primary Host and Co-Hosts of a private group:
// write one, and pin, lock or remove posted ones. From announcements.api.js (docs/api-announcements.md).
// The Primary Host posts to every Unit or one; a Co-Host to their own Units (when allowed).
// Coaches and Members read them on UnitAnnouncements.

import { useCallback, useState } from 'react';
import { CircleAlert, Lock, Pin } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { getFieldErrors } from '../../../../lib/apiErrors';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import {
    getAnnouncements,
    postAnnouncement,
    removeAnnouncement,
    updateAnnouncement,
} from '../../announcements.api';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { timeAgo } from '../../components/timeAgo';

const MAX_LENGTH = 1000;

/** Write and manage the group's announcements (pinned first, then newest). */
export default function GroupAnnouncements() {
    const { group } = useOutletContext();
    const load = useCallback(() => getAnnouncements(group.id), [group.id]);
    const { data, setData, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the announcements">
            {data && <AnnouncementsView group={group} data={data} setData={setData} reload={reload} />}
        </PageState>
    );
}

function AnnouncementsView({ group, data, setData, reload }) {
    const isPrimary = group.role === 'host';
    const [draft, setDraft] = useState('');
    const [audience, setAudience] = useState(0);
    const [pinDraft, setPinDraft] = useState(false);
    const [posting, setPosting] = useState(false);
    const [postError, setPostError] = useState('');
    const [busyId, setBusyId] = useState(null);
    const [removing, setRemoving] = useState(null);
    const [actionError, setActionError] = useState('');

    const latest = data.announcements.toSorted((a, b) => b.created_at.localeCompare(a.created_at))[0];

    async function publish(event) {
        event.preventDefault();
        setPosting(true);
        setPostError('');
        try {
            const posted = await postAnnouncement(group.id, {
                body: draft.trim(),
                unitIds: data.audiences[audience]?.unit_ids ?? [],
                pinned: isPrimary && pinDraft,
            });
            setData((current) => ({ ...current, announcements: sortPosts([posted, ...current.announcements]) }));
            setDraft('');
            setPinDraft(false);
        } catch (failure) {
            const errors = getFieldErrors(failure);
            setPostError(errors.body ?? errors.unit_ids ?? failure.response?.data?.message ?? 'Couldn’t post it. Try again.');
        } finally {
            setPosting(false);
        }
    }

    async function change(post, changes) {
        setBusyId(post.id);
        setActionError('');
        try {
            const updated = await updateAnnouncement(group.id, post.id, changes);
            setData((current) => ({
                ...current,
                announcements: sortPosts(current.announcements.map((item) => (item.id === post.id ? updated : item))),
            }));
        } catch (failure) {
            setActionError(failure.response?.data?.message ?? 'That didn’t work. Try again.');
        } finally {
            setBusyId(null);
        }
    }

    async function confirmRemove() {
        setBusyId(removing.id);
        setActionError('');
        try {
            await removeAnnouncement(group.id, removing.id);
            setData((current) => ({
                ...current,
                announcements: current.announcements.filter((item) => item.id !== removing.id),
            }));
        } catch (failure) {
            setActionError(failure.response?.data?.message ?? 'Couldn’t remove it. Try again.');
            reload();
        } finally {
            setBusyId(null);
            setRemoving(null);
        }
    }

    return (
        <div className="grid grid-cols-[1fr_340px] items-start gap-4">
            <div className="flex flex-col gap-4">
                {data.can_post ? (
                    <Panel
                        title="New announcement"
                        subtitle="Members can read announcements. They can’t post in a private group."
                    >
                        <form onSubmit={publish}>
                            <textarea
                                value={draft}
                                onChange={(event) => setDraft(event.target.value)}
                                placeholder="Write an announcement"
                                aria-label="New announcement"
                                maxLength={MAX_LENGTH}
                                rows={3}
                                className="mt-4 w-full resize-none rounded-xl border border-divider px-3 py-2.5 text-sm text-ink outline-none placeholder:text-ink/40 focus:border-brand"
                            />
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <span className="mr-1 text-xs font-semibold text-ink">Send to</span>
                                {data.audiences.map((item, index) => (
                                    <button
                                        key={item.label}
                                        type="button"
                                        aria-pressed={audience === index}
                                        onClick={() => setAudience(index)}
                                        className={cn(
                                            'h-7 rounded-full px-2.5 text-xs font-semibold transition-colors',
                                            audience === index ? 'bg-brand text-white' : 'bg-canvas text-ink hover:bg-divider',
                                        )}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                            {postError && <p className="mt-2 text-xs text-danger">{postError}</p>}
                            <div className="mt-3 flex items-center gap-4">
                                <Button
                                    type="submit"
                                    variant="accent"
                                    size="sm"
                                    disabled={!draft.trim()}
                                    loading={posting}
                                    loadingText="Posting…"
                                >
                                    Publish
                                </Button>
                                {isPrimary && (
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
                                )}
                                <span className="ml-auto text-xs text-muted tabular-nums">
                                    {draft.length} / {MAX_LENGTH}
                                </span>
                            </div>
                        </form>
                    </Panel>
                ) : (
                    <p className="rounded-xl bg-accent-soft px-4 py-3 text-xs text-[#B84A0F]">
                        The Primary Host hasn’t let Co-Hosts post announcements. You can still read them here.
                    </p>
                )}

                <Panel title="Posted announcements" subtitle="Pinned first, then newest.">
                    {actionError && <p className="mt-2 text-xs text-danger">{actionError}</p>}
                    {data.announcements.length > 0 ? (
                        <ul className="mt-3">
                            {data.announcements.map((post) => (
                                <li
                                    key={post.id}
                                    className="flex items-start justify-between gap-4 border-t border-divider py-3"
                                >
                                    <div className="min-w-0">
                                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                                            {post.mine ? 'You' : post.author.name}
                                            {post.author.role && (
                                                <span className="text-xs font-normal text-muted">{post.author.role}</span>
                                            )}
                                            {post.pinned && <Pill tone="success">Pinned</Pill>}
                                            {post.locked && (
                                                <Pill>
                                                    <Lock aria-hidden="true" className="mr-1 inline size-3" />
                                                    Locked
                                                </Pill>
                                            )}
                                        </p>
                                        <p className="mt-1 text-sm whitespace-pre-line text-ink">{post.body}</p>
                                        <p className="mt-1 text-xs text-muted">
                                            {timeAgo(post.created_at)} · {post.audience} · seen by {post.seen} of {post.total}
                                        </p>
                                    </div>
                                    {post.can_manage && (
                                        <div className="flex shrink-0 gap-2">
                                            {isPrimary && (
                                                <Button
                                                    variant="neutral"
                                                    size="sm"
                                                    disabled={busyId === post.id}
                                                    onClick={() => change(post, { pinned: !post.pinned })}
                                                >
                                                    {post.pinned ? 'Unpin' : 'Pin'}
                                                </Button>
                                            )}
                                            {isPrimary && (
                                                <Button
                                                    variant="neutral"
                                                    size="sm"
                                                    disabled={busyId === post.id}
                                                    onClick={() => change(post, { locked: !post.locked })}
                                                >
                                                    {post.locked ? 'Unlock' : 'Lock'}
                                                </Button>
                                            )}
                                            <button
                                                type="button"
                                                disabled={busyId === post.id}
                                                onClick={() => setRemoving(post)}
                                                className="h-9 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-danger hover:bg-canvas disabled:opacity-50"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-muted">No announcements yet.</p>
                    )}
                </Panel>
            </div>

            <div className="flex flex-col gap-4">
                <Panel
                    title="Seen by"
                    subtitle={latest ? `Latest announcement: ${latest.seen} of ${latest.total} members` : 'Nothing posted yet.'}
                >
                    {latest && (
                        <div className="mt-3 h-2 rounded-full bg-divider">
                            <div
                                className="h-full rounded-full bg-brand"
                                style={{ width: `${latest.total ? Math.round((latest.seen / latest.total) * 100) : 0}%` }}
                            />
                        </div>
                    )}
                </Panel>
                <Notice className="bg-divider/60 text-ink" title="Private groups use announcements only">
                    No member posts or reactions. {isPrimary ? 'Locked posts can only be changed by you.' : 'You can remove your own posts unless the Primary Host locked them.'}
                </Notice>
            </div>

            <ConfirmDialog
                open={Boolean(removing)}
                title="Remove this announcement?"
                confirmLabel="Remove"
                loading={Boolean(busyId)}
                loadingText="Removing…"
                onConfirm={confirmRemove}
                onCancel={() => setRemoving(null)}
            >
                Members won’t see it anymore. This can’t be undone.
            </ConfirmDialog>
        </div>
    );
}

/** Pinned first, then newest. */
function sortPosts(posts) {
    return posts.toSorted((a, b) => Number(b.pinned) - Number(a.pinned) || b.created_at.localeCompare(a.created_at));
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
