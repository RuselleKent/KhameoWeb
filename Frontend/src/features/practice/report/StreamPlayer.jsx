// FRONTEND ONLY: no backend calls (the audio URL comes from report.api.js). Plays a recording in the page.
// Stream-only: there are no browser controls, so there's no download or "save audio as" menu.
// It can play just part of the recording (a section: `from` to `to`), show markers on the waveform (slide changes,
// filler words), and be told to jump to a moment from outside (`ref.current.playAt(ms)`).

import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { clock } from './reportText';

const BARS = 72;
const SPEEDS = [1, 1.25, 1.5, 0.75];

/** The same made-up waveform every time for the same seed (the mock and the real audio both use it). */
function bars(seed, count) {
    let hash = [...seed].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
    return Array.from({ length: count }, () => {
        hash = (hash * 1103515245 + 12345) >>> 0;
        return 0.25 + ((hash >>> 8) % 1000) / 1333;
    });
}

/**
 * <StreamPlayer url={report.audio.url} from={part.start_ms} to={part.end_ms} label="Introduction" ref={player}
 *               markers={[{ at_ms, kind: 'slide' | 'filler', label }]} speed />
 * Times are session time (ms). Without from/to it plays everything (`to` defaults to durationMs).
 */
export default function StreamPlayer(props) {
    // A new part (or recording) starts fresh: stopped, at its beginning.
    return <Player key={`${props.url}|${props.from ?? 0}|${props.to}`} {...props} />;
}

function Player({ url, from = 0, to, durationMs, label, markers = [], speed = false, ref, className }) {
    const audio = useRef(null);
    const end = to ?? durationMs ?? 0;
    const length = Math.max(1, end - from);
    const [playing, setPlaying] = useState(false);
    const [at, setAt] = useState(from); // session time now playing
    const [rate, setRate] = useState(1);
    const shape = useMemo(() => bars(`${label}-${from}`, BARS), [label, from]);

    useEffect(() => {
        if (audio.current) audio.current.playbackRate = rate;
    }, [rate]);

    function seek(ms) {
        const target = Math.min(Math.max(ms, from), end);
        if (audio.current) audio.current.currentTime = target / 1000;
        setAt(target);
    }

    function toggle() {
        const element = audio.current;
        if (!element) return;
        if (playing) {
            element.pause();
            return;
        }
        if (at >= end - 250) seek(from);
        element.play().catch(() => setPlaying(false));
    }

    useImperativeHandle(ref, () => ({
        playAt(ms) {
            seek(ms);
            audio.current?.play().catch(() => setPlaying(false));
        },
    }));

    function onTime() {
        const now = audio.current.currentTime * 1000;
        if (now >= end) {
            audio.current.pause();
            setAt(end);
            return;
        }
        setAt(now);
    }

    function onBarClick(event) {
        const box = event.currentTarget.getBoundingClientRect();
        seek(from + ((event.clientX - box.left) / box.width) * length);
    }

    const share = (at - from) / length;

    return (
        <div className={cn('flex items-center gap-4 rounded-xl bg-canvas px-4 py-3', className)}>
            <audio
                ref={audio}
                src={url ?? undefined}
                preload="metadata"
                onLoadedMetadata={(event) => {
                    event.currentTarget.currentTime = from / 1000;
                    event.currentTarget.playbackRate = rate;
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={onTime}
                onContextMenu={(event) => event.preventDefault()}
                className="hidden"
            />
            <button
                type="button"
                onClick={toggle}
                disabled={!url}
                aria-label={playing ? `Pause ${label}` : `Play ${label}`}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-dark text-white hover:bg-brand disabled:opacity-50"
            >
                {playing ? (
                    <Pause aria-hidden="true" className="size-4 fill-current" />
                ) : (
                    <Play aria-hidden="true" className="ml-0.5 size-4 fill-current" />
                )}
            </button>

            <div className="relative min-w-0 flex-1">
                <div
                    role="slider"
                    tabIndex={0}
                    aria-label={`Position in ${label}`}
                    aria-valuemin={0}
                    aria-valuemax={Math.round(length / 1000)}
                    aria-valuenow={Math.round((at - from) / 1000)}
                    aria-valuetext={`${clock(at - from)} of ${clock(length)}`}
                    onClick={onBarClick}
                    onKeyDown={(event) => {
                        if (event.key === 'ArrowRight') seek(at + 5000);
                        if (event.key === 'ArrowLeft') seek(at - 5000);
                    }}
                    className="flex h-10 cursor-pointer items-center gap-[3px]"
                >
                    {shape.map((height, index) => (
                        <span
                            key={index}
                            className={cn(
                                'w-[3px] flex-1 rounded-full',
                                index / BARS <= share ? 'bg-brand-dark' : 'bg-brand/25',
                            )}
                            style={{ height: `${height * 100}%` }}
                        />
                    ))}
                </div>
                {markers.map((marker, index) => {
                    const left = `${((marker.at_ms - from) / length) * 100}%`;
                    return marker.kind === 'slide' ? (
                        <span
                            key={index}
                            title={marker.label}
                            className="pointer-events-none absolute -top-3 h-[calc(100%+12px)] border-l border-ink/30 pl-1 text-[10px] leading-none text-muted"
                            style={{ left }}
                        >
                            {marker.label}
                        </span>
                    ) : (
                        <span
                            key={index}
                            title={marker.label}
                            className="pointer-events-none absolute -bottom-2 size-1.5 -translate-x-1/2 rounded-full bg-accent"
                            style={{ left }}
                        />
                    );
                })}
            </div>

            {speed && (
                <button
                    type="button"
                    onClick={() => setRate(SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length])}
                    aria-label={`Playback speed ${rate}×`}
                    className="shrink-0 rounded px-1.5 text-xs font-semibold text-ink hover:bg-ink/5"
                >
                    {rate}×
                </button>
            )}
            <span className="shrink-0 text-[13px] text-ink tabular-nums">
                {clock(at - from)} / {clock(length)}
            </span>
        </div>
    );
}
