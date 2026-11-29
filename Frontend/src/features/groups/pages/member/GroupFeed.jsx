// FRONTEND ONLY: a group's Feed tab (published recordings). Sample data, no backend calls.

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '../../../../hooks/useAuth';
import { cn } from '../../../../lib/utils';
import FeedPost from '../../components/FeedPost';
import Panel from '../../components/Panel';

const PAGE_SIZE = 6;

/**
 * Recordings from published activities. Filter by activity, sort by date,
 * play a recording, clap for it, and load more.
 */
export default function GroupFeed() {
    const { user } = useAuth();
    const yourName = user?.display_name || user?.name || 'You';

    // FRONTEND ONLY: none of this is saved. Claps, filter and sort reset on reload.
    const [activity, setActivity] = useState('all');
    const [newestFirst, setNewestFirst] = useState(true);
    const [shown, setShown] = useState(PAGE_SIZE);
    const [playingId, setPlayingId] = useState(null);
    const [clapped, setClapped] = useState(() => SAMPLE_POSTS.filter((post) => post.clapped).map((post) => post.id));

    const posts = SAMPLE_POSTS.filter((post) => activity === 'all' || post.activity === activity)
        .toSorted((a, b) => (newestFirst ? b.order - a.order : a.order - b.order))
        .map((post) => {
            const wasClapped = SAMPLE_POSTS.find((p) => p.id === post.id).clapped;
            const isClapped = clapped.includes(post.id);
            return {
                ...post,
                name: post.mine ? yourName : post.name,
                clapped: isClapped,
                claps: post.claps + (isClapped && !wasClapped ? 1 : 0) - (!isClapped && wasClapped ? 1 : 0),
            };
        });
    const visible = posts.slice(0, shown);
    const remaining = posts.length - visible.length;

    function chooseActivity(name) {
        setActivity(name);
        setShown(PAGE_SIZE);
    }

    function toggleClap(id) {
        setClapped((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    }

    return (
        <div className="grid grid-cols-[1fr_320px] items-start gap-6">
            <div>
                <div className="flex items-end justify-between gap-4">
                    <div className="flex items-baseline gap-3">
                        <h2 className="text-xl leading-tight text-ink">Feed</h2>
                        <p className="text-xs text-muted">Published activities only</p>
                    </div>
                    <p className="text-xs text-muted">Reactions only · no comments · coach feedback stays private</p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                    <div role="group" aria-label="Filter by activity" className="flex flex-1 flex-wrap gap-2">
                        <FilterChip selected={activity === 'all'} onClick={() => chooseActivity('all')}>
                            All published
                        </FilterChip>
                        {PUBLISHED_ACTIVITIES.map((item) => (
                            <FilterChip
                                key={item.name}
                                selected={activity === item.name}
                                onClick={() => chooseActivity(item.name)}
                            >
                                {item.label} · {item.posts}
                            </FilterChip>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={() => setNewestFirst((value) => !value)}
                        className="flex shrink-0 items-center gap-1 text-xs font-semibold text-ink"
                    >
                        Sort: {newestFirst ? 'Newest' : 'Oldest'}
                        <ChevronRight aria-hidden="true" className="size-3.5" />
                    </button>
                </div>

                <div className="mt-4 space-y-3">
                    {visible.map((post) => (
                        <FeedPost
                            key={post.id}
                            post={post}
                            playing={playingId === post.id}
                            onPlay={() => setPlayingId((id) => (id === post.id ? null : post.id))}
                            onClap={() => toggleClap(post.id)}
                        />
                    ))}

                    {visible.length === 0 && (
                        <p className="rounded-card border border-divider bg-white p-6 text-center text-sm text-muted">
                            No posts for this activity yet.
                        </p>
                    )}

                    {remaining > 0 && (
                        <button
                            type="button"
                            onClick={() => setShown((count) => count + PAGE_SIZE)}
                            className="h-11 w-full rounded-card border border-divider bg-white text-xs font-semibold text-ink hover:bg-canvas"
                        >
                            Load more · {remaining} more {remaining === 1 ? 'post' : 'posts'}
                        </button>
                    )}
                </div>
            </div>

            <aside className="space-y-4">
                <Panel title="How the feed works">
                    <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-5 text-muted">
                        <li>Only submissions from published activities appear here.</li>
                        <li>React with a Clap to give support to your co-members.</li>
                        <li>Coach feedback is private. Only the member who submitted can read it, on their own submission.</li>
                        <li>Be notified when a new activity post is published.</li>
                    </ul>
                </Panel>

                <Panel title="Published activities">
                    <ul className="mt-2 divide-y divide-divider">
                        {PUBLISHED_ACTIVITIES.map((item) => (
                            <li key={item.name}>
                                <button
                                    type="button"
                                    onClick={() => chooseActivity(item.name)}
                                    className="flex w-full items-center justify-between gap-3 py-2.5 text-left"
                                >
                                    <span
                                        className={cn(
                                            'text-xs font-semibold',
                                            activity === item.name ? 'text-brand' : 'text-ink',
                                        )}
                                    >
                                        {item.name}
                                    </span>
                                    <span className="text-xs text-muted">
                                        {item.date} · {item.posts} posts
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </Panel>
            </aside>
        </div>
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

// FRONTEND ONLY: sample data below. Replace with the group's published posts from the backend.

const PUBLISHED_ACTIVITIES = [
    { name: 'Storytelling Night', label: 'Storytelling Night', date: 'Oct 31', posts: 10 },
    { name: 'Impromptu Monday', label: 'Impromptu Monday · Oct 21', date: 'Oct 21', posts: 12 },
    { name: 'Persuasive Minute', label: 'Persuasive Minute', date: 'Oct 14', posts: 10 },
    { name: 'Two truths and a talk', label: 'Two truths and a talk', date: 'Sep 28', posts: 9 },
];

const STORY_PROMPT = 'Tell us about a small habit that changed your week.';

// `order` sorts by publish date (higher is newer). `mine` is the signed-in user's own post.
const SAMPLE_POSTS = [
    {
        id: 1,
        order: 9,
        name: 'Lisa Gonzales',
        slot: 1,
        activity: 'Storytelling Night',
        published: 'Oct 31',
        prompt: STORY_PROMPT,
        duration: '4:41',
        claps: 31,
    },
    {
        id: 2,
        order: 8,
        name: 'Jane Cruz',
        slot: 7,
        activity: 'Storytelling Night',
        published: 'Oct 31',
        prompt: STORY_PROMPT,
        duration: '4:20',
        claps: 24,
        mine: true,
    },
    {
        id: 3,
        order: 7,
        name: 'Mark Lim',
        slot: 2,
        activity: 'Storytelling Night',
        published: 'Oct 31',
        prompt: STORY_PROMPT,
        duration: '4:05',
        claps: 22,
        clapped: true,
    },
    {
        id: 4,
        order: 6,
        name: 'Gab Alonzo',
        slot: 3,
        activity: 'Storytelling Night',
        published: 'Oct 31',
        prompt: STORY_PROMPT,
        duration: '3:58',
        claps: 14,
    },
    {
        id: 5,
        order: 5,
        name: 'Mae Torres',
        slot: 4,
        activity: 'Impromptu Monday',
        published: 'Oct 22',
        prompt: 'What would you tell your first-year self?',
        duration: '1:00',
        claps: 19,
        clapped: true,
    },
    {
        id: 6,
        order: 4,
        name: 'Dan Lopez',
        slot: 5,
        activity: 'Persuasive Minute',
        published: 'Oct 15',
        prompt: 'Convince us to try one thing this week.',
        duration: '0:58',
        claps: 12,
    },
    {
        id: 7,
        order: 3,
        name: 'Rica Santos',
        slot: 1,
        activity: 'Impromptu Monday',
        published: 'Oct 22',
        prompt: 'What is one rule you would change at school?',
        duration: '1:00',
        claps: 17,
    },
    {
        id: 8,
        order: 2,
        name: 'Paolo Reyes',
        slot: 3,
        activity: 'Persuasive Minute',
        published: 'Oct 15',
        prompt: 'Convince us to try one thing this week.',
        duration: '1:00',
        claps: 9,
    },
    {
        id: 9,
        order: 1,
        name: 'Bea Navarro',
        slot: 2,
        activity: 'Two truths and a talk',
        published: 'Sep 29',
        prompt: 'Two truths and one lie about your hometown.',
        duration: '2:12',
        claps: 21,
    },
];