// FRONTEND ONLY: no backend yet. The small square buttons on a session (report, transcript, listen)
// and its retry button. Shared by the Cards and List views.

import { AlignLeft, FileText, Lock, Play, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../../lib/utils';
import { listenUrl, reportUrl, retryOf, transcriptUrl } from '../sessions';

const ICONS = {
    report: { icon: FileText, label: 'Open report', url: reportUrl },
    transcript: { icon: AlignLeft, label: 'Open transcript', url: transcriptUrl },
    listen: { icon: Play, label: 'Listen', url: listenUrl },
};

/** <IconLink session={session} action="report" /> */
export function IconLink({ session, action }) {
    const { icon: Icon, label, url } = ICONS[action];
    return (
        <Link
            to={url(session)}
            aria-label={`${label}: ${session.title}`}
            title={label}
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-divider text-ink hover:bg-canvas"
        >
            <Icon aria-hidden="true" className="size-3.5" />
        </Link>
    );
}

/**
 * Retry button: "Try again", "Rehearse again" or "Retry · 1 left"; locked when no attempts are left.
 * `compact` shows only the icon (List view).
 */
export function RetryButton({ session, compact = false }) {
    const retry = retryOf(session);
    const Icon = retry.locked ? Lock : RotateCcw;
    const classes = cn(
        'flex h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold',
        compact ? 'w-8 shrink-0' : 'flex-1 px-3',
        retry.locked ? 'cursor-not-allowed bg-canvas text-muted' : 'bg-brand-soft text-brand hover:bg-[#DCEDEA]',
    );
    const content = (
        <>
            <Icon aria-hidden="true" className="size-3.5" />
            {!compact && retry.label}
        </>
    );

    if (retry.locked) {
        return (
            <span className={classes} title={retry.label} aria-label={compact ? retry.label : undefined}>
                {content}
            </span>
        );
    }

    return (
        <Link
            to={session.retry_url}
            className={classes}
            title={retry.label}
            aria-label={compact ? `${retry.label}: ${session.title}` : undefined}
        >
            {content}
        </Link>
    );
}