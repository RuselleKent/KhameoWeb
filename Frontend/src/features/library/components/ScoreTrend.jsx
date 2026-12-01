// FRONTEND ONLY: no backend yet. Right column "Score trend": a line through your last 10 session scores.

import Panel from '../../groups/components/Panel';
import { formatShortDay } from '../../home/dates';

const WIDTH = 260;
const HEIGHT = 70;
const PADDING = 6;

/** `trend` comes from getLibrary(): [{ started_at, score }], oldest first. */
export default function ScoreTrend({ trend }) {
    if (trend.length < 2) {
        return (
            <Panel title="Score trend" subtitle="Latest score of your last 10 sessions">
                <p className="mt-4 text-xs text-muted">Finish two sessions to see your trend.</p>
            </Panel>
        );
    }

    const scores = trend.map((point) => point.score);
    const low = Math.min(...scores) - 5;
    const high = Math.max(...scores) + 5;
    const points = trend.map((point, index) => ({
        x: PADDING + (index / (trend.length - 1)) * (WIDTH - PADDING * 2),
        y: PADDING + (1 - (point.score - low) / (high - low)) * (HEIGHT - PADDING * 2),
    }));
    const first = trend[0];
    const last = trend[trend.length - 1];

    return (
        <Panel title="Score trend" subtitle="Latest score of your last 10 sessions">
            <svg
                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                className="mt-4 w-full"
                role="img"
                aria-label={`Scores went from ${first.score} to ${last.score}`}
            >
                <polyline
                    points={points.map((point) => `${point.x},${point.y}`).join(' ')}
                    fill="none"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    className="stroke-brand-dark"
                />
                {points.map((point, index) => (
                    <circle
                        key={index}
                        cx={point.x}
                        cy={point.y}
                        r="2.5"
                        strokeWidth="1.5"
                        className="fill-white stroke-brand-dark"
                    />
                ))}
            </svg>
            <div className="mt-3 flex justify-between text-[11px]">
                <span className="text-muted">
                    {formatShortDay(first.started_at)} · {first.score}
                </span>
                <span className="font-semibold text-brand">
                    {formatShortDay(last.started_at)} · {last.score}
                </span>
            </div>
        </Panel>
    );
}