// FRONTEND ONLY: no backend yet. "Filler words": how many per minute, and the ones used most.

import AnalyticsCard, { CardTitle } from './AnalyticsCard';

/** `fillers` comes from getAnalytics(): { per_minute, previous_per_minute, words: [{ word, count }] }. */
export default function FillerWords({ fillers }) {
    const { per_minute: perMinute, previous_per_minute: previous, words } = fillers;
    const trend = trendOf(perMinute, previous);

    return (
        <AnalyticsCard className="flex flex-col gap-2.5">
            <CardTitle>Filler words</CardTitle>
            <p className="flex items-baseline gap-2">
                <span className="font-display text-[28px] leading-tight text-ink">{perMinute.toFixed(1)}</span>
                <span className={`text-[12.5px] ${trend.className}`}>{trend.text}</span>
            </p>
            {words.length === 0 ? (
                <p className="text-[13px] text-muted">No filler words counted. Nice and clean.</p>
            ) : (
                <ul className="flex flex-col gap-2.5">
                    {words.map((item) => (
                        <li key={item.word} className="flex justify-between gap-3">
                            <span className="text-[13.5px] font-medium text-ink">“{item.word}”</span>
                            <span className="text-[13px] text-muted">
                                {item.count} {item.count === 1 ? 'time' : 'times'}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </AnalyticsCard>
    );
}

/** "per minute · down from 6.1" in green, "up from" in orange, or just "per minute". */
function trendOf(perMinute, previous) {
    if (previous == null) return { text: 'per minute', className: 'text-muted' };
    const before = previous.toFixed(1);
    if (perMinute < previous) return { text: `per minute · down from ${before}`, className: 'text-success' };
    if (perMinute > previous) return { text: `per minute · up from ${before}`, className: 'text-[#C25E1F]' };
    return { text: 'per minute · same as before', className: 'text-muted' };
}
