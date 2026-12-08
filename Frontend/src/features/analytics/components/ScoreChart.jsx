// FRONTEND ONLY: no backend yet. "Score per session": every session's latest score, oldest to newest.
// Points are coloured by source and open the session's report. The tooltip follows the pointer or keyboard
// focus, and rests on the best score.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../../lib/utils';
import { formatShortDay } from '../../home/dates';
import AnalyticsCard, { CardNote, CardTitle } from './AnalyticsCard';

// Layout in px (Figma: gridlines 189px apart, dates 14px under the lowest one, score labels in the first
// 40px). The top gridline sits 53px down so the tooltip over a top score doesn't cover the legend.
const HEIGHT = 276;
const PLOT_TOP = 53;
const PLOT_BOTTOM = 242;
const DATES_TOP = PLOT_BOTTOM + 14;
const LEFT = 40;
const RIGHT = 24;
const STEP = 10;
// Width of the drawing's coordinate space; it is stretched to the card's width.
const VIEW_WIDTH = 1000;

const DOT_COLORS = { solo: 'bg-brand', live: 'bg-accent', group: 'bg-brand-dark' };

const monthName = new Intl.DateTimeFormat('en-US', { month: 'long' });

/** `scores` comes from getAnalytics(): [{ session_id, title, kind, label, started_at, score }], oldest first. */
export default function ScoreChart({ scores }) {
    const [activeId, setActiveId] = useState(null);

    const { low, high, ticks } = scaleFor(scores.map((point) => point.score));
    const yOf = (score) => PLOT_BOTTOM - ((score - low) / (high - low)) * (PLOT_BOTTOM - PLOT_TOP);
    const ratioOf = (index) => (scores.length === 1 ? 0.5 : index / (scores.length - 1));
    const points = scores.map((point, index) => ({ ...point, ratio: ratioOf(index), y: yOf(point.score) }));

    const best = points.reduce((top, point) => (!top || point.score >= top.score ? point : top), null);
    const active = points.find((point) => point.session_id === activeId) ?? best;

    return (
        <AnalyticsCard className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <div className="flex flex-col gap-0.5">
                    <CardTitle>Score per session</CardTitle>
                    <CardNote>
                        Latest attempt of each session, oldest to newest. Click a point to open its report.
                    </CardNote>
                </div>
                <Legend scores={scores} />
            </div>

            <div className="relative" style={{ height: HEIGHT }}>
                <svg
                    aria-hidden="true"
                    viewBox={`0 0 ${VIEW_WIDTH} ${HEIGHT}`}
                    preserveAspectRatio="none"
                    className="absolute top-0 overflow-visible"
                    style={{ left: LEFT, width: `calc(100% - ${LEFT + RIGHT}px)`, height: HEIGHT }}
                >
                    {ticks.map((tick) => (
                        <line
                            key={tick}
                            x1={0}
                            x2={VIEW_WIDTH}
                            y1={yOf(tick)}
                            y2={yOf(tick)}
                            className="stroke-divider"
                            vectorEffect="non-scaling-stroke"
                        />
                    ))}
                    <polyline
                        points={points.map((point) => `${point.ratio * VIEW_WIDTH},${point.y}`).join(' ')}
                        fill="none"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        className="stroke-brand/25"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>

                {ticks.map((tick) => (
                    <span
                        key={tick}
                        aria-hidden="true"
                        className="absolute left-1 -translate-y-1/2 text-[11px] text-muted/70 tabular-nums"
                        style={{ top: yOf(tick) }}
                    >
                        {tick}
                    </span>
                ))}

                {labelIndexes(points.length).map((index) => (
                    <span
                        key={index}
                        aria-hidden="true"
                        className="absolute -translate-x-1/2 text-[11px] whitespace-nowrap text-muted/70"
                        style={{ left: xOf(points[index].ratio), top: DATES_TOP }}
                    >
                        {formatShortDay(points[index].started_at)}
                    </span>
                ))}

                <ol aria-label="Sessions, oldest first">
                    {points.map((point) => (
                        <li key={point.session_id}>
                            <Link
                                to={`/library/${point.session_id}`}
                                aria-label={`${point.title}, score ${point.score}, ${point.label}, ${formatShortDay(point.started_at)}. Open report.`}
                                onMouseEnter={() => setActiveId(point.session_id)}
                                onMouseLeave={() => setActiveId(null)}
                                onFocus={() => setActiveId(point.session_id)}
                                onBlur={() => setActiveId(null)}
                                className="group absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-accent"
                                style={{ left: xOf(point.ratio), top: point.y }}
                            >
                                <span
                                    className={cn(
                                        'size-[11px] rounded-full ring-2 ring-white transition-transform group-hover:scale-125',
                                        DOT_COLORS[point.kind] ?? DOT_COLORS.solo,
                                    )}
                                />
                            </Link>
                        </li>
                    ))}
                </ol>

                {active && <Tooltip point={active} isBest={active === best} />}
            </div>

            <Summary scores={scores} />
        </AnalyticsCard>
    );
}

/** Horizontal position of a point: `ratio` 0–1 across the plot, as a CSS length. */
function xOf(ratio) {
    return `calc(${LEFT}px + (100% - ${LEFT + RIGHT}px) * ${ratio})`;
}

/** Gridlines every 10 points, from just below the lowest score to just above the highest. */
function scaleFor(values) {
    let low = Math.max(0, Math.floor(Math.min(...values) / STEP) * STEP);
    let high = Math.min(100, Math.ceil(Math.max(...values) / STEP) * STEP);
    if (high === low) {
        if (high < 100) high += STEP;
        else low -= STEP;
    }
    const ticks = [];
    for (let tick = low; tick <= high; tick += STEP) ticks.push(tick);
    return { low, high, ticks };
}

/** Which points get a date under them: the first, the last and two in between. */
function labelIndexes(count) {
    if (count <= 4) return Array.from({ length: count }, (_, index) => index);
    const last = count - 1;
    return [...new Set([0, Math.round(last / 3), Math.round((last * 2) / 3), last])];
}

/** Dark box above the active point. Near the edges it lines up with the point instead of centring. */
function Tooltip({ point, isBest }) {
    const shift = point.ratio < 0.1 ? '-20px' : point.ratio > 0.9 ? 'calc(-100% + 20px)' : '-50%';
    const source = point.kind === 'solo' ? 'Solo' : point.label;

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute flex flex-col gap-0.5 rounded-[10px] bg-ink px-2.5 py-2 whitespace-nowrap"
            style={{ left: xOf(point.ratio), top: point.y - 12, transform: `translate(${shift}, -100%)` }}
        >
            <span className="text-xs font-semibold text-white">
                {point.title} · {point.score}
            </span>
            <span className="text-[11px] text-white/75">
                {source} · {formatShortDay(point.started_at)}
                {isBest && ' · best score'}
            </span>
        </div>
    );
}

/** One dot per source in the chart. More than one group shares the label "Groups". */
function Legend({ scores }) {
    const labelOf = (kind) => scores.find((point) => point.kind === kind)?.label;
    const groups = [...new Set(scores.filter((point) => point.kind === 'group').map((point) => point.label))];
    const items = [
        labelOf('solo') && { kind: 'solo', label: labelOf('solo') },
        labelOf('live') && { kind: 'live', label: labelOf('live') },
        groups.length > 0 && { kind: 'group', label: groups.length === 1 ? groups[0] : 'Groups' },
    ].filter(Boolean);

    return (
        <ul className="flex flex-wrap items-center gap-3">
            {items.map((item) => (
                <li key={item.kind} className="flex items-center gap-1.5 text-xs whitespace-nowrap text-muted">
                    <span aria-hidden="true" className={cn('size-2 rounded-full', DOT_COLORS[item.kind])} />
                    {item.label}
                </li>
            ))}
        </ul>
    );
}

/** Grey strip under the chart: month against month, how many sessions were in the latest month, the lowest. */
function Summary({ scores }) {
    const months = [];
    scores.forEach((point) => {
        const date = new Date(point.started_at);
        const key = `${date.getFullYear()}-${date.getMonth()}`;
        const current = months[months.length - 1];
        if (current?.key === key) current.scores.push(point.score);
        else months.push({ key, name: monthName.format(date), scores: [point.score] });
    });
    const average = (list) => Math.round(list.reduce((sum, value) => sum + value, 0) / list.length);
    const latest = months[months.length - 1];
    const lowest = scores.reduce((low, point) => (!low || point.score < low.score ? point : low), null);

    const items = [];
    if (months.length >= 2) {
        const previous = months[months.length - 2];
        items.push(
            `${previous.name} average ${average(previous.scores)} → ${latest.name} average ${average(latest.scores)}`,
        );
        items.push(`${latest.scores.length} of ${scores.length} sessions were in ${latest.name}`);
    } else {
        items.push(`${scores.length} ${scores.length === 1 ? 'session' : 'sessions'} in ${latest.name}`);
    }
    if (scores.length >= 2) items.push(`Lowest: ${lowest.title} · ${lowest.score}`);

    return (
        <ul className="flex flex-wrap gap-x-6 gap-y-1 rounded-xl bg-canvas px-3.5 py-2.5 text-[12.5px] font-medium text-ink/80">
            {items.map((item) => (
                <li key={item}>{item}</li>
            ))}
        </ul>
    );
}
