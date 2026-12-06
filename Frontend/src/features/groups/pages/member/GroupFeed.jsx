// A public group's Feed (/groups/:groupId/feed), for everyone in it: submissions of activities whose results
// were posted, newest first. Filter by activity, clap, and load more. From getFeed() and setClap() in
// public.api.js (docs/api-public-groups.md section 5).

import { useCallback, useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { formatShortDay } from '../../../home/dates';
import { cn } from '../../../../lib/utils';
import FeedPost from '../../components/FeedPost';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import { formatSeconds } from '../../components/timeAgo';
import { getFeed, setClap } from '../../public.api';

export default function GroupFeed() {
    const { group } = useOutletContext();
    const [params, setParams] = useSearchParams();
    const activity = params.get('activity') ? Number(params.get('activity')) : null;
    const sort = params.get('sort') === 'oldest' ? 'oldest' : 'newest';
    const [state, setState] = useState({ key: null, data: null, error: null });
    const [page, setPage] = useState(1);
    const [loadingMore, setLoadingMore] = useState(false);
    const [playingId, setPlayingId] = useState(null);
    const key = `${activity}:${sort}`;

    const load = useCallback(() => {
        getFeed(group.id, { activity, sort, page: 1 })
            .then((data) => setState({ key, data, error: null }))
            .catch((error) => setState({ key, data: null, error }));
    }, [group.id, activity, sort, key]);

    useEffect(() => {
        load();
    }, [load]);

    function choose(changes) {
        const next = new URLSearchParams(params);
        Object.entries(changes).forEach(([name, value]) => (value ? next.set(name, value) : next.delete(name)));
        setParams(next, { replace: true });
        setPage(1);
    }

    async function loadMore() {
        setLoadingMore(true);
        try {
            const more = await getFeed(group.id, { activity, sort, page: page + 1 });
            setState((current) => ({ ...current, data: { ...current.data, posts: [...current.data.posts, ...more.posts] } }));
            setPage(page + 1);
        } finally {
            setLoadingMore(false);
        }
    }

    async function toggleClap(post) {
        const clapped = !post.clapped;
        // Show it right away; the server's count replaces it.
        updatePost(post.id, { clapped, claps: post.claps + (clapped ? 1 : -1) });
        try {
            updatePost(post.id, await setClap(group.id, post.id, clapped));
        } catch {
            updatePost(post.id, { clapped: post.clapped, claps: post.claps });
        }
    }

    function updatePost(id, changes) {
        setState((current) => ({
            ...current,
            data: { ...current.data, posts: current.data.posts.map((item) => (item.id === id ? { ...item, ...changes } : item)) },
        }));
    }

    const data = state.data;
    const remaining = data ? data.total - data.posts.length : 0;

    return (
        <PageState loading={state.key !== key && !state.error} error={state.error} onRetry={load} label="the Feed">
            {data && (
                <div className="grid grid-cols-[1fr_320px] items-start gap-6">
                    <div>
                        <div className="flex items-end justify-between gap-4">
                            <div className="flex items-baseline gap-3">
                                <h2 className="text-xl leading-tight text-ink">Feed</h2>
                                <p className="text-xs text-muted">Published activities only</p>
                            </div>
                            <p className="text-xs text-muted">Claps only · no comments · Coach feedback stays private</p>
                        </div>

                        <div className="mt-4 flex items-center gap-2">
                            <div role="group" aria-label="Filter by activity" className="flex flex-1 flex-wrap gap-2">
                                <FilterChip selected={!activity} onClick={() => choose({ activity: null })}>
                                    All published
                                </FilterChip>
                                {data.activities.map((item) => (
                                    <FilterChip key={item.id} selected={activity === item.id} onClick={() => choose({ activity: item.id })}>
                                        {item.title} · {item.posts}
                                    </FilterChip>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => choose({ sort: sort === 'newest' ? 'oldest' : null })}
                                className="flex shrink-0 items-center gap-1 text-xs font-semibold text-ink"
                            >
                                Sort: {sort === 'newest' ? 'Newest' : 'Oldest'}
                                <ChevronRight aria-hidden="true" className="size-3.5" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-3">
                            {data.posts.map((post) => (
                                <FeedPost
                                    key={post.id}
                                    post={{
                                        ...post,
                                        slot: post.slot ?? '—',
                                        published: formatShortDay(post.published_at),
                                        duration: formatSeconds(post.duration_seconds),
                                        prompt: post.prompt ?? '',
                                    }}
                                    playing={playingId === post.id}
                                    onPlay={() => setPlayingId((id) => (id === post.id ? null : post.id))}
                                    onClap={() => toggleClap(post)}
                                />
                            ))}

                            {data.posts.length === 0 && (
                                <p className="rounded-card border border-divider bg-white p-6 text-center text-sm text-muted">
                                    Nothing in the Feed yet. Submissions show up here once an activity is posted.
                                </p>
                            )}

                            {remaining > 0 && (
                                <button
                                    type="button"
                                    disabled={loadingMore}
                                    onClick={loadMore}
                                    className="h-10 w-full rounded-xl border border-line bg-white text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-60"
                                >
                                    {loadingMore ? 'Loading…' : `Load more · ${remaining} more ${remaining === 1 ? 'post' : 'posts'}`}
                                </button>
                            )}
                        </div>
                    </div>

                    <aside className="space-y-4">
                        <Panel title="How the feed works">
                            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-ink">
                                <li>Only submissions from posted activities appear here.</li>
                                <li>Clap to support your co-members.</li>
                                <li>Coach feedback is private. Only the member who submitted reads it, on their own submission.</li>
                            </ul>
                        </Panel>
                        <Panel title="Published activities">
                            <ul className="mt-3 space-y-2">
                                {data.activities.map((item) => (
                                    <li key={item.id}>
                                        <button type="button" onClick={() => choose({ activity: item.id })} className="text-left">
                                            <span className={cn('block text-xs font-semibold', activity === item.id ? 'text-brand' : 'text-ink')}>
                                                {item.title}
                                            </span>
                                            <span className="block text-xs text-muted">
                                                {formatShortDay(item.published_at)} · {item.posts} posts
                                            </span>
                                        </button>
                                    </li>
                                ))}
                                {data.activities.length === 0 && <li className="text-xs text-muted">None yet.</li>}
                            </ul>
                        </Panel>
                    </aside>
                </div>
            )}
        </PageState>
    );
}

function FilterChip({ selected, onClick, children }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={cn(
                'h-7 rounded-full border px-3 text-xs font-semibold transition-colors',
                selected ? 'border-brand bg-brand-soft text-brand' : 'border-transparent text-ink hover:bg-divider/60',
            )}
        >
            {children}
        </button>
    );
}
