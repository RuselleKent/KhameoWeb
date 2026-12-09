// FRONTEND ONLY: no backend yet. "Four pillars": Content, Delivery, Structure and Engagement out of 100.

import { formatChange } from '../../home/dates';
import AnalyticsCard, { CardNote, CardTitle } from './AnalyticsCard';

// A pillar below this score gets the orange bar (same rule as the pillars on Home).
const LOW_SCORE = 65;

/** `pillars` comes from getAnalytics(): [{ name, score, change }]. */
export default function PillarScores({ pillars }) {
    const weakest = pillars.reduce((low, pillar) => (!low || pillar.score < low.score ? pillar : low), null);

    return (
        <AnalyticsCard className="flex flex-col gap-3">
            <CardTitle>Four pillars</CardTitle>
            <CardNote>Average across your sessions, change vs. last week.</CardNote>
            <ul className="flex flex-col gap-3">
                {pillars.map((pillar) => (
                    <li key={pillar.name} className="flex items-center gap-3">
                        <span className="w-[92px] shrink-0 text-[13.5px] font-medium text-ink">{pillar.name}</span>
                        <span
                            role="meter"
                            aria-label={pillar.name}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={pillar.score}
                            className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-divider/70"
                        >
                            <span
                                className={`block h-full rounded-full ${pillar.score < LOW_SCORE ? 'bg-accent' : 'bg-brand'}`}
                                style={{ width: `${pillar.score}%` }}
                            />
                        </span>
                        <span className="w-[60px] shrink-0 text-right text-[12.5px] font-medium text-ink/80 tabular-nums">
                            {pillar.score}
                            {pillar.change != null && ` · ${formatChange(pillar.change)}`}
                        </span>
                    </li>
                ))}
            </ul>
            {weakest && (
                <p className="text-[12.5px] font-semibold text-[#C25E1F]">Weakest area: {weakest.name}</p>
            )}
        </AnalyticsCard>
    );
}
