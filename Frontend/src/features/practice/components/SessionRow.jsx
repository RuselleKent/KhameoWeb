// FRONTEND ONLY: no backend yet (Retry and Delete call practice.api.js through LatestSessions).
// One row of "Latest sessions": still processing, failed (retry or delete), or scored (report, compare, delete).

import Pill from '../../groups/components/Pill';
import { formatShortDay, formatTime } from '../../home/dates';
import { formatLength } from '../practiceText';
import PillButton from './PillButton';

/** `busy` is true while this row's retry or delete is running. */
export default function SessionRow({ session, busy, onRetry, onDelete }) {
    const when = `${formatShortDay(session.recorded_at)}, ${formatTime(session.recorded_at)} · ${formatLength(session.length_seconds)} min`;

    if (session.status === 'processing') {
        const { step, total, label, percent, minutes_left: minutesLeft } = session.processing;
        return (
            <Row lead={<Pill tone="info">Processing</Pill>}>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{session.title}</p>
                    <p className="text-xs text-muted">{when}</p>
                    <div className="mt-1.5 flex justify-between text-xs text-ink">
                        <span>{label}</span>
                        <span className="text-muted">
                            Step {step} of {total}
                        </span>
                    </div>
                    <div
                        role="progressbar"
                        aria-label={`${session.title}: ${label}`}
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#ECE9DF]"
                    >
                        <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                        About {minutesLeft} minute{minutesLeft === 1 ? '' : 's'} left. You can leave this page; we will
                        notify you.
                    </p>
                </div>
            </Row>
        );
    }

    if (session.status === 'failed') {
        return (
            <Row lead={<Pill tone="danger">Failed</Pill>}>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{session.title}</p>
                    <p className="text-xs text-muted">{when}</p>
                    <p className="text-xs text-danger">
                        We could not finish scoring this attempt. Your recording is saved and nothing was lost.
                    </p>
                </div>
                <div className="flex shrink-0 gap-2">
                    <PillButton tone="primary" disabled={busy} onClick={onRetry}>
                        Retry evaluation
                    </PillButton>
                    <DeleteButton title={session.title} disabled={busy} onClick={onDelete} />
                </div>
            </Row>
        );
    }

    return (
        <Row
            lead={<span className="text-[32px] leading-none font-semibold text-ink tabular-nums">{session.score}</span>}
        >
            <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{session.title}</p>
                <p className="text-xs text-muted">
                    {formatShortDay(session.recorded_at)} · {session.feedback}
                </p>
            </div>
            <div className="flex shrink-0 gap-2">
                {/* FRONTEND ONLY: reports and comparing aren't built yet; these open placeholder pages. */}
                <PillButton to={`/practice/${session.id}/report`}>View report</PillButton>
                {session.compare_with && (
                    <PillButton
                        to={`/practice/compare?a=${session.compare_with}&b=${session.id}`}
                        aria-label={`Compare ${session.title} with your previous attempt`}
                    >
                        Compare
                    </PillButton>
                )}
                <DeleteButton title={session.title} disabled={busy} onClick={onDelete} />
            </div>
        </Row>
    );
}

function Row({ lead, children }) {
    return (
        <li className="flex items-center gap-4 border-t border-divider py-4 first:border-t-0">
            <div className="flex w-20 shrink-0 justify-center">{lead}</div>
            {children}
        </li>
    );
}

function DeleteButton({ title, disabled, onClick }) {
    return (
        <PillButton tone="danger" disabled={disabled} aria-label={`Delete ${title}`} onClick={onClick}>
            Delete
        </PillButton>
    );
}