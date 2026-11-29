// FRONTEND ONLY: recording bar with a play button and waveform. No real audio yet.

import { Pause, Play } from 'lucide-react';
import { cn } from '../../../lib/utils';

/**
 * <AudioClip duration="4:20" seed="Jane Cruz" playing={playing} onPlay={...} label="Jane's recording" />
 * `seed` keeps the waveform the same shape every time. `className` sets the box size (e.g. "py-8").
 */
export default function AudioClip({ duration, seed, playing, onPlay, label = 'recording', className }) {
    return (
        <div className={cn('flex items-center gap-4 rounded-xl bg-canvas px-3 py-2.5', className)}>
            {/* FRONTEND ONLY: play only changes the icon; there is no recording yet. */}
            <button
                type="button"
                onClick={onPlay}
                aria-label={playing ? `Pause ${label}` : `Play ${label}`}
                className="flex shrink-0 items-center gap-2 text-xs font-semibold text-ink"
            >
                {playing ? (
                    <Pause aria-hidden="true" className="size-3.5 fill-current" />
                ) : (
                    <Play aria-hidden="true" className="size-3.5 fill-current" />
                )}
                {duration} · audio only
            </button>
            <Waveform seed={seed} active={playing} />
        </div>
    );
}

/** Decorative bars. Heights come from `seed` so a clip always draws the same shape. */
function Waveform({ seed, active }) {
    const bars = Array.from({ length: 40 }, (_, i) => {
        const code = seed.charCodeAt(i % seed.length);
        return 25 + ((code * (i + 7)) % 75);
    });

    return (
        <div aria-hidden="true" className="flex h-7 flex-1 items-center gap-[3px]">
            {bars.map((height, i) => (
                <span
                    key={i}
                    className={cn('w-[3px] rounded-full', active ? 'bg-accent' : 'bg-brand-dark')}
                    style={{ height: `${height}%` }}
                />
            ))}
        </div>
    );
}