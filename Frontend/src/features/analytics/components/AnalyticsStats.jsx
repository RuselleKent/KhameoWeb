// FRONTEND ONLY: no backend yet. The four coloured numbers under the Analytics filters.

import { formatChange, formatShortDay } from '../../home/dates';
import { formatSpeaking } from '../../library/format';

/** `stats` comes from getAnalytics(). Only shown when at least one session matches the filters. */
export default function AnalyticsStats({ stats }) {
    const { improvement, best } = stats;
    const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

    const tiles = [
        {
            label: 'Average score',
            value: stats.average_score ?? '—',
            note: `Latest attempt of ${plural(stats.sessions, 'session')}`,
            className: 'bg-brand-soft',
        },
        {
            label: 'Improvement',
            value: improvement ? formatChange(improvement.change) : '—',
            note: improvement
                ? `${improvement.label} · ${formatShortDay(improvement.from)} → ${formatShortDay(improvement.to)}`
                : 'Needs two sessions from one source',
            className: 'bg-[#E6ECFA]',
        },
        {
            label: 'Best score',
            value: best ? best.score : '—',
            note: best ? `${best.title} · ${formatShortDay(best.started_at)}` : 'No scored sessions yet',
            className: 'bg-accent-soft',
        },
        {
            label: 'Time speaking',
            value: formatSpeaking(stats.speaking_seconds),
            note: [plural(stats.attempts, 'attempt'), stats.streak_days > 0 && `${stats.streak_days}-day streak`]
                .filter(Boolean)
                .join(' · '),
            className: 'bg-[#EFE9F7]',
        },
    ];

    return (
        <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {tiles.map((tile) => (
                <div key={tile.label} className={`flex flex-col gap-1 rounded-2xl px-[18px] py-4 ${tile.className}`}>
                    <dt className="text-[13px] font-medium text-ink/80">{tile.label}</dt>
                    <dd className="font-display text-[28px] leading-tight text-ink">{tile.value}</dd>
                    <dd className="text-xs text-muted">{tile.note}</dd>
                </div>
            ))}
        </dl>
    );
}
