// FRONTEND ONLY: no backend calls (the words come from the Brain through useLiveRecording). The live transcript
// beside the room, in paragraphs with the time each began; the newest is highlighted. It follows the newest words
// while "Auto-scrolling" is on; "Hide" folds the words away for people who find them distracting.

import { useEffect, useRef, useState } from 'react';
import { cn } from '../../../lib/utils';
import { formatClock } from './roomSteps';

const LISTENING = {
    recording: 'Listening…',
    reconnecting: 'Reconnecting… your words are kept and sent when it’s back.',
    paused: 'Paused',
    saving: 'Saving your last words…',
    starting: 'Getting ready…',
};

/** `live` is useLiveRecording()'s value. */
export default function TranscriptPanel({ live }) {
    const [autoScroll, setAutoScroll] = useState(true);
    const [hidden, setHidden] = useState(false);
    const box = useRef(null);
    const { paragraphs } = live.transcript;

    useEffect(() => {
        if (autoScroll && box.current) box.current.scrollTop = box.current.scrollHeight;
    }, [autoScroll, paragraphs, live.interim, hidden]);

    // The words still settling count as the newest paragraph.
    const rows = live.interim
        ? [...paragraphs, { id: 'interim', at_ms: live.elapsedMs, text: live.interim, settling: true }]
        : paragraphs;

    return (
        <section
            aria-label="Live transcript"
            className="flex min-h-0 flex-col rounded-card border border-divider bg-white p-5"
        >
            <header className="flex items-center gap-2">
                <h2 className="flex-1 text-lg tracking-[-0.01em] text-ink">Live transcript</h2>
                {!hidden && (
                    <button
                        type="button"
                        aria-pressed={autoScroll}
                        onClick={() => setAutoScroll(!autoScroll)}
                        className={cn(
                            'rounded-full px-3 py-1.5 text-[13px] font-semibold',
                            autoScroll ? 'bg-brand-soft text-brand' : 'border border-line text-muted hover:bg-canvas',
                        )}
                    >
                        {autoScroll ? 'Auto-scrolling' : 'Auto-scroll off'}
                    </button>
                )}
                <button
                    type="button"
                    onClick={() => setHidden(!hidden)}
                    className="rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold text-ink hover:bg-canvas"
                >
                    {hidden ? 'Show' : 'Hide'}
                </button>
            </header>
            <p className="mt-2 border-b border-divider pb-4 text-[13px] text-muted">
                {live.transcription === false
                    ? 'Live words aren’t available right now. Keep going: your recording continues and is scored the same way.'
                    : 'Your words appear here as you speak.'}
            </p>

            {hidden ? (
                <p className="mt-4 text-[13px] text-muted">
                    The transcript is hidden. Your speech is still being recorded.
                </p>
            ) : (
                <div ref={box} className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
                    {rows.map((row, rowIndex) => {
                        const newest = rowIndex === rows.length - 1;
                        return (
                            <div key={row.id} className={cn('flex gap-4', newest && 'rounded-lg bg-brand-soft p-3')}>
                                <span className="w-10 shrink-0 text-xs leading-[25px] text-muted tabular-nums">
                                    {formatClock(row.at_ms)}
                                </span>
                                <p className={cn('text-base leading-normal', newest ? 'text-brand' : 'text-ink')}>
                                    {row.text}
                                    {row.settling && '…'}
                                </p>
                            </div>
                        );
                    })}
                </div>
            )}

            {LISTENING[live.status] && (
                <p className="mt-4 flex items-center gap-2 text-[13px] text-muted" role="status">
                    <span
                        aria-hidden="true"
                        className={cn(
                            'size-1.5 rounded-full',
                            live.status === 'recording' ? 'animate-pulse bg-brand' : 'bg-muted',
                        )}
                    />
                    {LISTENING[live.status]}
                </p>
            )}
        </section>
    );
}