// FRONTEND ONLY: no backend calls. A section's transcript in the report: each line with its time (click to hear it),
// filler words and long sentences highlighted, pauses shown, and the coach's notes under the lines they're about.

import { useState } from 'react';
import { cn } from '../../../lib/utils';
import { stamp } from './reportText';

/** Splits a line's text around its marks: [{ text, mark }] where mark is null or { kind }. */
function pieces(text, marks) {
    const out = [];
    let rest = text;
    for (const mark of marks) {
        const at = rest.indexOf(mark.text);
        if (at < 0) continue;
        if (at > 0) out.push({ text: rest.slice(0, at), mark: null });
        out.push({ text: mark.text, mark });
        rest = rest.slice(at + mark.text.length);
    }
    if (rest) out.push({ text: rest, mark: null });
    return out;
}

const NOTE = {
    strength: 'Strength',
    coaching: 'Coaching cue',
};

/** <Transcript lines={part.transcript} showSlides onPlay={(ms) => player.current.playAt(ms)} /> */
export default function Transcript({ lines, showSlides = false, onPlay, title = 'Transcript review' }) {
    const [highlight, setHighlight] = useState(true);

    return (
        <section aria-label={title}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg tracking-[-0.01em] text-ink">{title}</h2>
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-ink">
                    Highlight fillers and flags
                    <input
                        type="checkbox"
                        checked={highlight}
                        onChange={(event) => setHighlight(event.target.checked)}
                        className="peer sr-only"
                    />
                    <span
                        aria-hidden="true"
                        className="relative h-5 w-9 rounded-full bg-line transition-colors peer-checked:bg-brand-dark peer-focus-visible:outline-2 peer-focus-visible:outline-accent after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"
                    />
                </label>
            </div>
            <p className="mt-1 text-xs text-muted">Key excerpts · Session time. Select a time to hear that moment.</p>

            <ol className="mt-4 space-y-2">
                {lines.map((line, index) => (
                    <li
                        key={index}
                        className={cn(
                            'flex gap-4 rounded-lg px-3 py-3',
                            line.note?.kind === 'strength' && highlight && 'bg-brand-soft',
                        )}
                    >
                        <button
                            type="button"
                            onClick={() => onPlay?.(line.at_ms)}
                            aria-label={`Play from ${stamp(line.at_ms)}`}
                            className="w-12 shrink-0 text-left text-xs leading-6 font-semibold text-brand tabular-nums hover:underline"
                        >
                            {stamp(line.at_ms)}
                            {showSlides && line.slide && (
                                <span className="block font-normal text-muted">Slide {line.slide}</span>
                            )}
                        </button>
                        <div className="min-w-0 flex-1">
                            {line.kind === 'pause' ? (
                                <p className="text-sm text-muted italic">[pause {line.seconds} s]</p>
                            ) : (
                                <p className="text-sm leading-6 text-ink">
                                    {pieces(line.text, highlight ? line.marks : []).map((piece, pieceIndex) =>
                                        !piece.mark ? (
                                            <span key={pieceIndex}>{piece.text}</span>
                                        ) : piece.mark.kind === 'filler' ? (
                                            <mark
                                                key={pieceIndex}
                                                className="rounded bg-accent-soft px-0.5 font-semibold text-[#B84A0F]"
                                            >
                                                {piece.text}
                                                <span className="sr-only"> (filler word)</span>
                                            </mark>
                                        ) : (
                                            <span
                                                key={pieceIndex}
                                                className="underline decoration-accent decoration-2 underline-offset-4"
                                            >
                                                {piece.text}
                                                <span className="ml-1 rounded-full bg-accent-soft px-1.5 py-0.5 align-middle text-[10px] font-semibold text-[#B84A0F] no-underline">
                                                    Long sentence
                                                </span>
                                            </span>
                                        ),
                                    )}
                                </p>
                            )}
                            {line.note && (
                                <p
                                    className={cn(
                                        'mt-1 text-[13px] font-semibold',
                                        line.note.kind === 'strength' ? 'text-brand' : 'text-[#B84A0F]',
                                    )}
                                >
                                    {NOTE[line.note.kind]} · {line.note.text}
                                </p>
                            )}
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
}
