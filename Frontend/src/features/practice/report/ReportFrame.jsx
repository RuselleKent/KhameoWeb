// FRONTEND ONLY: Laravel isn't connected yet (report.api.js answers from report.mock.js). What the overall report
// and every section (or question) report share: loading the report, and the top of the page with its two tabs.

import { useCallback } from 'react';
import { Check } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import { getReport } from './report.api';
import { clock, partWord } from './reportText';

const SUBTITLE = {
    visual: (report) => `Solo Practice · Guided · Visual outlines · ${report.parts.length} sections`,
    memorized: (report) => `Solo Practice · Guided · Memorized · ${report.parts.length} sections · script hidden`,
    question: (report) => `Solo Practice · Spontaneous · Practice Question · ${report.parts.length} questions, no script`,
};

/**
 * Loads the report for the page's :sessionId and renders children(report) once it's there.
 * Not evaluated yet → the Evaluating page; gone → Solo Practice.
 */
export function ReportLoader({ children }) {
    const { sessionId } = useParams();
    const load = useCallback(() => getReport(sessionId), [sessionId]);
    const { data: report, loading, error, reload } = useLoad(load);

    if (error?.response?.status === 409) return <Navigate to={`/practice/${sessionId}/evaluating`} replace />;
    if (error?.response?.status === 404) return <Navigate to="/practice" replace />;

    return (
        <section>
            <LoadState loading={loading} error={error} onRetry={reload}>
                {report && children(report)}
            </LoadState>
        </section>
    );
}

/**
 * Title, what it was, "Rehearsal complete", Practice again, and the Overall / Section reports tabs.
 * `part` is the section (or question) index on a part report; leave it out on the overall report.
 */
export function ReportHeader({ report, part = null }) {
    const base = `/practice/${report.session_id}/report`;
    const count = report.parts.length;
    const delivered =
        report.mode === 'question'
            ? `${report.metrics.answered.count} of ${report.metrics.answered.total} questions answered`
            : `${count} of ${count} sections delivered`;
    const tab = (isActive) =>
        cn(
            'rounded-full px-3 py-1.5 text-[13px] font-semibold',
            isActive ? 'bg-brand-dark text-white' : 'text-brand hover:bg-brand-soft',
        );

    return (
        <>
            <header className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="text-[32px] leading-tight tracking-[-0.02em] text-ink">{report.title}</h1>
                    <p className="mt-1 text-[13px] text-muted">{SUBTITLE[report.mode](report)}</p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-[13px] font-semibold text-success">
                        <Check aria-hidden="true" className="size-3.5" />
                        {report.mode === 'question' ? 'Simulation complete' : 'Rehearsal complete'}
                    </span>
                    {/* The microphone test shows "Focus your next rehearsal" from this report. */}
                    <Button to={`/practice/${report.session_id}/mic-check`} state={{ focus: report.focus }}>
                        Practice again
                    </Button>
                </div>
            </header>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <nav aria-label="Report pages" className="flex gap-2">
                    <Link to={base} className={tab(part === null)} aria-current={part === null ? 'page' : undefined}>
                        Overall report
                    </Link>
                    <Link
                        to={`${base}/${part === null ? 1 : part + 1}`}
                        className={tab(part !== null)}
                        aria-current={part !== null ? 'page' : undefined}
                    >
                        {partWord(report.mode, { capital: true })} reports · {count}
                    </Link>
                </nav>
                <p className="text-[13px] text-muted">
                    {report.presenter.name} · {delivered} · {clock(report.used_ms)} of {clock(report.plan_ms)}
                </p>
            </div>

            <p className="mt-4 rounded-lg bg-brand-soft/60 px-3 py-2.5 text-[13px] text-muted">
                <span className="mr-2 font-semibold text-brand">Report</span>
                Scores, timings{report.mode === 'memorized' ? ', recall' : ''} and playback from this{' '}
                {report.mode === 'question' ? 'session' : 'rehearsal'}.
            </p>
        </>
    );
}

/** One pillar as a labelled bar with its note. */
export function PillarBar({ pillar }) {
    return (
        <div>
            <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold text-ink">{pillar.name}</span>
                <span className="text-sm font-semibold text-brand tabular-nums">{pillar.score}/100</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-divider">
                <div className="h-full rounded-full bg-brand-dark" style={{ width: `${pillar.score}%` }} />
            </div>
            {pillar.note && <p className="mt-1.5 text-xs text-muted">{pillar.note}</p>}
        </div>
    );
}
