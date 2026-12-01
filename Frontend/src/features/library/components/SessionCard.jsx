// FRONTEND ONLY: no backend yet. One session in the Cards view.

import { ArrowRight } from 'lucide-react';
import Pill from '../../groups/components/Pill';
import { formatChange, formatShortDay } from '../../home/dates';
import { formatLength } from '../format';
import { changeOf, kindOf, scoreColor, scoreOf, sourceLabel } from '../sessions';
import SessionMenu from './SessionMenu';
import { IconLink, RetryButton } from './SessionActions';
import SourceIcon from './SourceIcon';

export default function SessionCard({ session, onArchive }) {
    const score = scoreOf(session);
    const change = changeOf(session);

    return (
        <article className="flex w-full flex-col rounded-card border border-divider bg-white p-4">
            <header className="flex items-start gap-2.5">
                <SourceIcon kind={session.kind} logoUrl={session.group?.logo_url} />
                <div className="min-w-0 flex-1">
                    <p className={`truncate text-[11px] font-semibold ${kindOf(session).text}`}>
                        {sourceLabel(session)}
                    </p>
                    <p className="text-[11px] text-muted">
                        {formatShortDay(session.started_at)} · {formatLength(session.duration_seconds)} min
                    </p>
                </div>
                <SessionMenu session={session} onArchive={onArchive} />
            </header>

            <h3 className="mt-3 truncate text-sm font-semibold text-ink">{session.title}</h3>
            <p className="mt-1 truncate text-xs text-muted">{session.detail}</p>

            <div className="mt-3 flex items-center gap-3">
                <span className={`font-display text-[32px] leading-none ${scoreColor(score)}`}>
                    <span className="sr-only">Score </span>
                    {score}
                </span>
                {session.kind === 'group' && session.attempts.length > 1 ? (
                    <AttemptTrail attempts={session.attempts} />
                ) : (
                    change != null && <Pill tone="success">{formatChange(change)}</Pill>
                )}
            </div>

            {/* Pushes the buttons to the bottom so every card in a row lines up. */}
            <div className="flex-1" />
            <footer className="mt-4 flex gap-2 border-t border-divider pt-3">
                <IconLink session={session} action="report" />
                <IconLink session={session} action="transcript" />
                <IconLink session={session} action="listen" />
                <RetryButton session={session} />
            </footer>
        </article>
    );
}

/** "Latest of 2 attempts · #1 · 72 → #2 · 79" (group activities, where the host limits attempts). */
function AttemptTrail({ attempts }) {
    const first = attempts[0];
    const last = attempts[attempts.length - 1];

    return (
        <div className="text-[11px] text-muted">
            <p>Latest of {attempts.length} attempts</p>
            <p className="mt-1 flex items-center gap-1">
                <Pill>#1 · {first}</Pill>
                <ArrowRight aria-hidden="true" className="size-3" />
                <Pill tone="success">
                    #{attempts.length} · {last}
                </Pill>
            </p>
        </div>
    );
}