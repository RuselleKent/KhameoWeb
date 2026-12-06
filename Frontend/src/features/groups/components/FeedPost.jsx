// One post in a public group's Feed: who, the prompt, the recording bar and the Clap button.

import { cn } from '../../../lib/utils';
import AudioClip from './AudioClip';
import Pill from './Pill';

// Avatar colours, picked from the name so each person keeps the same one.
const AVATAR_TONES = [
    'bg-brand-soft text-brand',
    'bg-accent-soft text-[#B84A0F]',
    'bg-[#E6ECFA] text-[#3756A6]',
    'bg-[#FBE4E2] text-danger',
];

/**
 * A published recording: who posted it, the prompt, an audio bar and the Clap button.
 * `mine` posts get an orange border. Reactions are claps only (no comments).
 *
 * post = { name, slot, activity, published, prompt, duration, claps, clapped, mine }
 */
export default function FeedPost({ post, playing, onPlay, onClap }) {
    const initials = post.name
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
    const tone = AVATAR_TONES[post.name.length % AVATAR_TONES.length];

    return (
        <article
            className={cn('rounded-card border bg-white p-4', post.mine ? 'border-accent/50' : 'border-divider')}
        >
            <div className="flex items-start gap-3">
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold', tone)}>
                    {initials}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">
                        {post.name}
                        {post.mine && ' · you'}
                        <span className="font-normal text-muted"> · Slot #{post.slot}</span>
                    </p>
                    <p className="text-xs text-muted">
                        {post.activity} · published {post.published}
                    </p>
                </div>
                <Pill>{post.activity}</Pill>
            </div>

            <p className="mt-3 text-sm text-ink">"{post.prompt}"</p>

            <AudioClip
                className="mt-3"
                duration={post.duration}
                seed={post.name}
                playing={playing}
                onPlay={onPlay}
                label={`${post.name}'s recording`}
            />

            <button
                type="button"
                onClick={onClap}
                aria-pressed={post.clapped}
                className={cn(
                    'mt-3 inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors',
                    post.clapped
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-transparent bg-canvas text-muted hover:text-ink',
                )}
            >
                <span aria-hidden="true">👏</span>
                Clap · {post.claps}
            </button>
        </article>
    );
}