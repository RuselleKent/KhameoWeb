// FRONTEND ONLY: no backend yet. "Speaking pace": words per minute on a slow-to-fast bar with the target range.

import AnalyticsCard, { CardTitle } from './AnalyticsCard';

// The ends of the bar, in words per minute.
const SLOWEST = 110;
const FASTEST = 240;

const percentOf = (wpm) => Math.min(100, Math.max(0, ((wpm - SLOWEST) / (FASTEST - SLOWEST)) * 100));

/** `pace` comes from getAnalytics(): { wpm, target_min, target_max, long_pauses_per_session }. */
export default function SpeakingPace({ pace }) {
    const { wpm, target_min: targetMin, target_max: targetMax, long_pauses_per_session: pauses } = pace;
    const zoneStart = percentOf(targetMin);
    const zoneEnd = percentOf(targetMax);

    return (
        <AnalyticsCard className="flex flex-col gap-2.5">
            <CardTitle>Speaking pace</CardTitle>
            <p className="flex items-baseline gap-2">
                <span className="font-display text-[28px] leading-tight text-ink">{wpm}</span>
                <span className="text-[12.5px] text-muted">words per minute</span>
            </p>
            <span
                role="meter"
                aria-label="Speaking pace in words per minute"
                aria-valuemin={SLOWEST}
                aria-valuemax={FASTEST}
                aria-valuenow={wpm}
                aria-valuetext={`${wpm} words per minute, target ${targetMin} to ${targetMax}`}
                className="relative my-0.5 h-2.5 rounded-full bg-divider/70"
            >
                <span
                    className="absolute inset-y-0 rounded-full bg-[#CFE3DD]"
                    style={{ left: `${zoneStart}%`, width: `${zoneEnd - zoneStart}%` }}
                />
                <span
                    className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand"
                    style={{ left: `${percentOf(wpm)}%` }}
                />
            </span>
            <p className="flex justify-between gap-3 text-[11.5px]">
                <span className="text-muted/70">Slow</span>
                <span className="font-semibold text-success">
                    Target {targetMin}–{targetMax}
                </span>
                <span className="text-muted/70">Fast</span>
            </p>
            <p className="text-[12.5px] text-muted">
                {placeOf(wpm, targetMin, targetMax)} {pausesText(pauses)}
            </p>
        </AnalyticsCard>
    );
}

function placeOf(wpm, targetMin, targetMax) {
    if (wpm < targetMin) return 'A little slow, below the target range.';
    if (wpm > targetMax) return 'A little fast, above the target range.';
    return 'Inside the target range.';
}

function pausesText(pauses) {
    if (pauses === 0) return 'No long pauses.';
    return `About ${pauses} long ${pauses === 1 ? 'pause' : 'pauses'} per session.`;
}
