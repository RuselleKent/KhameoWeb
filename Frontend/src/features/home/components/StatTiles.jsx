// The four coloured numbers under the Next up card.

import { formatChange } from '../dates';

/** `stats` comes from getHome(). A new account has 0s and no average yet. */
export default function StatTiles({ stats }) {
    const hasScore = stats.average_score !== null;

    const tiles = [
        {
            label: 'Due this week',
            value: stats.due_this_week,
            note: 'Activities and submissions',
            className: 'bg-brand-soft',
        },
        {
            label: 'Practice streak',
            value: `${stats.streak_days} ${stats.streak_days === 1 ? 'day' : 'days'}`,
            note: stats.best_streak === '0 days' ? 'Practice today to start one' : `Best: ${stats.best_streak}`,
            className: 'bg-accent-soft',
        },
        {
            label: 'Average score',
            value: hasScore ? stats.average_score : '—',
            note: !hasScore
                ? 'No scored sessions yet'
                : stats.average_change === null
                  ? 'Last 30 days'
                  : `${formatChange(stats.average_change)} from last week`,
            className: 'bg-[#E6ECFA]',
        },
        {
            label: 'Minutes practiced',
            value: stats.minutes_this_week,
            note: 'This week',
            className: 'bg-[#EFE9F7]',
        },
    ];

    return (
        <dl className="grid grid-cols-4 gap-3">
            {tiles.map((tile) => (
                <div key={tile.label} className={`rounded-card p-4 ${tile.className}`}>
                    <dt className="text-xs text-muted">{tile.label}</dt>
                    <dd className="mt-1 font-display text-[28px] leading-tight text-ink">{tile.value}</dd>
                    <dd className="mt-1 text-xs text-muted">{tile.note}</dd>
                </div>
            ))}
        </dl>
    );
}