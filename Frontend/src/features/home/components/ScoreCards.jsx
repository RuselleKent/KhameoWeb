// Right column of Home: the overall health score ring and the four pillars.

import { Link } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';
import { formatChange, formatShortDay } from '../dates';

// A pillar below this score gets the orange bar.
const LOW_SCORE = 65;

/** Big ring with the overall score. `health` comes from getHome(); null until the first scored session. */
export function HealthScore({ health }) {
    if (!health) {
        return (
            <Panel title="Overall health score">
                <p className="mt-3 text-sm font-semibold text-ink">No score yet</p>
                <p className="mt-1 text-xs text-muted">Finish a practice session and your first score shows up here.</p>
                <Button to="/practice" size="sm" className="mt-4">
                    Start practice
                </Button>
            </Panel>
        );
    }

    const onTrack = health.change >= 0;

    return (
        <Panel title="Overall health score" action={<AnalyticsLink label="Analytics" />}>
            <div className="mt-3 flex items-center gap-4">
                <ScoreRing score={health.score} />
                <div>
                    <p className="text-sm font-semibold text-ink">
                        {onTrack ? 'You’re on track' : 'Slipping a little'}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                        {formatChange(health.change)} points since {formatShortDay(health.since)}.
                    </p>
                    <p className="text-xs text-muted">Weakest area: {health.weakest_pillar}.</p>
                </div>
            </div>
        </Panel>
    );
}

/** One bar per pillar. `pillars` comes from getHome(); empty until the first scored session. */
export function PillarBars({ pillars }) {
    if (pillars.length === 0) {
        return (
            <Panel title="Four pillars">
                <p className="mt-3 text-xs text-muted">
                    Content, Delivery, Structure and Engagement are scored after your first practice session.
                </p>
            </Panel>
        );
    }

    return (
        <Panel title="Four pillars" action={<AnalyticsLink label="Details" />}>
            <ul className="mt-3 space-y-2.5">
                {pillars.map((pillar) => (
                    <li key={pillar.name} className="grid grid-cols-[72px_1fr_52px] items-center gap-2 text-xs">
                        <span className="text-ink">{pillar.name}</span>
                        <span
                            role="meter"
                            aria-label={pillar.name}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={pillar.score}
                            className="h-1.5 overflow-hidden rounded-full bg-divider"
                        >
                            <span
                                className={`block h-full rounded-full ${pillar.score < LOW_SCORE ? 'bg-accent' : 'bg-brand'}`}
                                style={{ width: `${pillar.score}%` }}
                            />
                        </span>
                        <span className="text-right text-muted tabular-nums">
                            {pillar.score} · {formatChange(pillar.change)}
                        </span>
                    </li>
                ))}
            </ul>
        </Panel>
    );
}

function AnalyticsLink({ label }) {
    return (
        <Link to="/analytics" className="text-xs font-semibold text-brand hover:underline">
            {label}
        </Link>
    );
}

/** A ring filled to `score` out of 100, with the number in the middle. */
function ScoreRing({ score }) {
    const radius = 34;
    const circumference = 2 * Math.PI * radius;

    return (
        <div className="relative size-20 shrink-0">
            <svg viewBox="0 0 80 80" className="size-20 -rotate-90" aria-hidden="true">
                <circle cx="40" cy="40" r={radius} fill="none" strokeWidth="7" className="stroke-divider" />
                <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - score / 100)}
                    className="stroke-brand-dark"
                />
            </svg>
            <span className="absolute inset-0 grid place-items-center font-display text-2xl text-ink">
                <span className="sr-only">Score </span>
                {score}
            </span>
        </div>
    );
}