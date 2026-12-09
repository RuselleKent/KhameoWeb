// FRONTEND ONLY: no backend yet. The right column of Analytics: what to work on next, the session that
// improved most, minutes spoken per week, and personal bests.

import { RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import { formatChange, formatShortDay } from '../../home/dates';
import SourceIcon from '../../library/components/SourceIcon';
import { formatLength } from '../../library/format';
import AnalyticsCard, { CardNote, CardTitle } from './AnalyticsCard';

/** Dark teal card with the weakest pillar and a tip. `focus` is { pillar, score, tip }. */
export function FocusNext({ focus }) {
    return (
        <section className="flex flex-col items-start gap-3 rounded-card bg-brand p-5">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-white/75 uppercase">Focus next</h2>
            <p className="font-display text-lg leading-snug text-white">
                {focus.pillar} is your lowest pillar at {focus.score}. {focus.tip}
            </p>
            <Button to="/practice" variant="accent" size="sm">
                <RotateCcw aria-hidden="true" className="size-4" />
                Start focused practice
            </Button>
        </section>
    );
}

/** The session with the biggest jump between attempts; the whole card opens its report. */
export function MostImproved({ session }) {
    if (!session) {
        return (
            <AnalyticsCard className="flex flex-col gap-2.5">
                <CardTitle>Most improved</CardTitle>
                <CardNote>Try a session again and your biggest jump shows here.</CardNote>
            </AnalyticsCard>
        );
    }

    const { attempts } = session;
    const gain = attempts[attempts.length - 1] - attempts[0];

    return (
        <AnalyticsCard
            as={Link}
            to={`/library/${session.session_id}`}
            className="flex flex-col gap-2.5 transition-shadow hover:shadow-[0_6px_18px_rgba(18,31,28,0.1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
            <CardTitle>Most improved</CardTitle>
            <div className="flex items-center gap-3">
                <SourceIcon kind={session.kind} logoUrl={session.logo_url} className="size-9 rounded-[10px]" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="truncate text-sm font-semibold text-ink">{session.title}</p>
                    <p className="text-xs text-muted">
                        {attempts.length} attempts · {attempts.join(' → ')}
                    </p>
                </div>
                <span className="rounded-full bg-success-soft px-[9px] py-[3px] text-xs font-semibold text-success">
                    {formatChange(gain)}
                </span>
            </div>
        </AnalyticsCard>
    );
}

/** One bar per week, this week in orange. `weeks` is [{ week_start, minutes }], oldest first. */
export function WeeklyMinutes({ weeks }) {
    const tallest = Math.max(1, ...weeks.map((week) => week.minutes));
    const thisWeek = weeks[weeks.length - 1];

    return (
        <AnalyticsCard className="flex flex-col gap-2.5">
            <CardTitle>Time speaking per week</CardTitle>
            <ol className="flex h-[150px] items-end gap-2.5">
                {weeks.map((week, index) => {
                    const current = index === weeks.length - 1;
                    // The tallest bar is 100px; a week with any minutes stays visible.
                    const height = week.minutes ? Math.max(4, Math.round((week.minutes / tallest) * 100)) : 2;
                    return (
                        <li key={week.week_start} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                            <span className="text-[11px] font-semibold text-ink/80 tabular-nums">{week.minutes}</span>
                            <span
                                aria-hidden="true"
                                className={cn('w-full max-w-[26px] rounded-md', current ? 'bg-accent' : 'bg-brand')}
                                style={{ height }}
                            />
                            <span className="text-[10.5px] whitespace-nowrap text-muted/70">
                                <span className="sr-only">Week of </span>
                                {formatShortDay(dateOf(week.week_start))}
                            </span>
                        </li>
                    );
                })}
            </ol>
            <CardNote>Minutes per week. This week so far: {thisWeek?.minutes ?? 0} min.</CardNote>
        </AnalyticsCard>
    );
}

/** All-time bests. `bests` is personal_bests from getAnalytics(). */
export function PersonalBests({ bests }) {
    const { highest_score: highest, longest_session: longest, best_live_part: live } = bests;
    const streak = bests.longest_streak_days;
    const rows = [
        { label: 'Highest score', value: highest && `${highest.score} · ${highest.title}` },
        { label: 'Longest session', value: longest && `${formatLength(longest.seconds)} · ${longest.title}` },
        {
            label: 'Best live part',
            value: live && `${live.score} · ${live.part}, ${formatShortDay(live.started_at)}`,
        },
        { label: 'Longest streak', value: streak > 0 && `${streak} ${streak === 1 ? 'day' : 'days'}` },
    ];

    return (
        <AnalyticsCard className="flex flex-col gap-2.5">
            <CardTitle>Personal bests</CardTitle>
            <dl className="flex flex-col gap-2.5 text-[13px]">
                {rows.map((row) => (
                    <div key={row.label} className="flex justify-between gap-4">
                        <dt className="shrink-0 text-muted">{row.label}</dt>
                        <dd className="min-w-0 truncate text-right font-semibold text-ink">{row.value || '—'}</dd>
                    </div>
                ))}
            </dl>
        </AnalyticsCard>
    );
}

/** "2026-10-26" → that day at local midnight (new Date('2026-10-26') would be UTC and can show the day before). */
function dateOf(day) {
    const [year, month, date] = day.split('-').map(Number);
    return new Date(year, month - 1, date);
}
