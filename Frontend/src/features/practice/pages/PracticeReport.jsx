// FRONTEND ONLY: Laravel isn't connected yet (report.api.js answers from report.mock.js). Solo Practice · the
// overall report (/practice/:sessionId/report), for all three delivery methods:
// - The overall score (the average of the sections or questions), a headline, and the four pillars
// - Every section (or question): time, score, Review → its own report
// - What to carry forward, what to focus on next, and one focused next step
// - Visual outlines also get the full session audio (marked by section) and every slide at a glance

import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import { ReportHeader, ReportLoader } from '../report/ReportFrame';
import { BANDS, clock, partWord, stamp, versusPlan } from '../report/reportText';
import StreamPlayer from '../report/StreamPlayer';

export default function PracticeReport() {
    return <ReportLoader>{(report) => <Overall report={report} />}</ReportLoader>;
}

function Overall({ report }) {
    const base = `/practice/${report.session_id}/report`;
    const count = report.parts.length;
    const word = partWord(report.mode, { plural: true });
    const overPlan = report.used_ms - report.plan_ms;
    const next = report.parts[report.next_step.part];

    return (
        <>
            <title>{`Report · ${report.title} · Khameo`}</title>
            <ReportHeader report={report} />

            <div className="mt-4 grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
                <section className="rounded-card bg-brand-soft p-5" aria-label="Overall practice score">
                    <p className="text-sm font-semibold text-brand">Overall practice score</p>
                    <p className="mt-3 font-display text-[56px] leading-none text-ink">
                        {report.score}
                        <span className="ml-2 font-sans text-base text-muted">/ 100</span>
                    </p>
                    <p className="mt-4 text-xs text-muted">
                        Average of {count} {partWord(report.mode)} score{count === 1 ? '' : 's'}
                    </p>
                </section>

                <section className="rounded-card border border-divider bg-white p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <h2 className="text-[22px] leading-tight tracking-[-0.01em] text-ink">{report.headline}</h2>
                        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                            {BANDS[report.band]}
                        </span>
                    </div>
                    <p className="mt-3 text-sm text-ink">{report.summary}</p>
                    <p className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[13px] text-muted">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-brand">
                            <Check aria-hidden="true" className="size-4" />
                            {report.mode === 'memorized' &&
                                `${report.metrics.key_points.covered} of ${report.metrics.key_points.total} key points covered`}
                            {report.mode === 'question' &&
                                `${report.metrics.answered.count} of ${report.metrics.answered.total} questions answered`}
                            {report.mode === 'visual' && `${count} of ${count} sections delivered`}
                        </span>
                        <span>
                            {clock(report.used_ms)} used ·{' '}
                            {overPlan > 0
                                ? `${clock(overPlan)} over the ${clock(report.plan_ms)} plan`
                                : `${clock(-overPlan)} within the ${clock(report.plan_ms)} plan`}
                        </span>
                        <span>
                            {report.mode === 'memorized' &&
                                `${report.metrics.cue_openings} cue opening${report.metrics.cue_openings === 1 ? '' : 's'} · `}
                            {report.metrics.pace_wpm} wpm · {report.metrics.filler_words} filler words
                        </span>
                    </p>
                </section>
            </div>

            <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="The four pillars">
                {report.pillars.map((pillar) => (
                    <li key={pillar.id} className="rounded-card border border-divider bg-white px-4 py-4">
                        <div className="flex items-baseline justify-between gap-3">
                            <span className="text-sm font-semibold text-ink">{pillar.name}</span>
                            <span className="text-sm font-semibold text-brand tabular-nums">{pillar.score}/100</span>
                        </div>
                        <p className="mt-2 text-xs text-muted">{pillar.note}</p>
                    </li>
                ))}
            </ul>

            {report.mode === 'visual' && (
                <section className="mt-4 rounded-card border border-divider bg-white p-5">
                    <h2 className="text-lg tracking-[-0.01em] text-ink">Full session audio</h2>
                    <StreamPlayer
                        className="mt-4"
                        url={report.audio.url}
                        durationMs={report.audio.duration_ms}
                        label="the full session"
                        speed
                        markers={report.parts.map((part) => ({ at_ms: part.start_ms, kind: 'slide', label: `${part.index + 1}` }))}
                    />
                </section>
            )}

            <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
                <section className="rounded-card border border-divider bg-white p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="text-lg tracking-[-0.01em] text-ink">Your {count === 5 ? 'five' : count} {word}</h2>
                        <p className="text-xs text-muted">
                            {report.mode === 'question' ? 'Practice feedback' : 'Each section is weighted from the four pillars'} ·
                            Select a {partWord(report.mode)} to review
                        </p>
                    </div>
                    <table className="mt-4 w-full text-left text-sm">
                        <thead className="text-xs text-muted">
                            <tr className="border-b border-divider">
                                <th scope="col" className="w-8 pb-3 font-normal">
                                    <span className="sr-only">Number</span>
                                </th>
                                <th scope="col" className="pb-3 font-normal">
                                    {partWord(report.mode, { capital: true })}
                                </th>
                                <th scope="col" className="w-24 pb-3 font-normal">
                                    {report.mode === 'question' ? 'Duration' : 'Time vs plan'}
                                </th>
                                <th scope="col" className="w-28 pb-3 font-normal">
                                    Score / 100
                                </th>
                                <th scope="col" className="w-20 pb-3 font-normal">
                                    <span className="sr-only">Details</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {report.parts.map((part) => {
                                const used = part.end_ms - part.start_ms;
                                const plan = versusPlan(used, part.plan_ms);
                                return (
                                    <tr key={part.index} className="border-b border-divider last:border-0">
                                        <td className="py-4 align-top font-semibold text-ink">{part.index + 1}</td>
                                        <td className="py-4 pr-4 align-top">
                                            <Link
                                                to={`${base}/${part.index + 1}`}
                                                className="font-semibold text-ink hover:text-brand hover:underline"
                                            >
                                                {part.question ?? part.title}
                                            </Link>
                                            <p className="mt-1 text-xs text-muted">{partDetail(report.mode, part)}</p>
                                        </td>
                                        <td
                                            className={cn(
                                                'py-4 align-top tabular-nums',
                                                plan.state === 'over' ? 'font-semibold text-[#B84A0F]' : 'text-ink',
                                            )}
                                        >
                                            {report.mode === 'question' ? stamp(used) : plan.text}
                                        </td>
                                        <td className="py-4 align-top">
                                            <span className="font-semibold text-brand tabular-nums">{part.score}</span>
                                            <div className="mt-1.5 h-1 w-20 overflow-hidden rounded-full bg-divider">
                                                <div className="h-full rounded-full bg-brand-dark" style={{ width: `${part.score}%` }} />
                                            </div>
                                        </td>
                                        <td className="py-4 text-right align-top">
                                            <Link
                                                to={`${base}/${part.index + 1}`}
                                                className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline"
                                                aria-label={`Review ${part.title}`}
                                            >
                                                Review
                                                <ArrowRight aria-hidden="true" className="size-3.5" />
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </section>

                <div className="space-y-4">
                    <section className="rounded-card border border-divider bg-white p-5">
                        <h2 className="text-lg tracking-[-0.01em] text-ink">What to carry forward</h2>
                        <ul className="mt-3 space-y-4">
                            {report.carry_forward.map((item) => (
                                <li key={item.title}>
                                    <p className="flex items-center gap-1.5 text-sm font-semibold text-brand">
                                        <Check aria-hidden="true" className="size-4" />
                                        {item.title}
                                    </p>
                                    <p className="mt-1 text-[13px] text-ink">{item.text}</p>
                                </li>
                            ))}
                        </ul>
                    </section>
                    <section className="rounded-card bg-[#F3F2EF] p-5">
                        <h2 className="text-lg tracking-[-0.01em] text-ink">Focus your next rehearsal</h2>
                        <ol className="mt-3 space-y-4">
                            {report.focus.map((item, index) => (
                                <li key={item.title}>
                                    <p className="text-sm font-semibold text-[#B84A0F]">
                                        {index + 1} · {item.title}
                                    </p>
                                    <p className="mt-1 text-[13px] text-ink">{item.text}</p>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>
            </div>

            {report.mode === 'visual' && <SlideStrip report={report} />}

            <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-card border border-divider bg-white p-5">
                <div className="min-w-0">
                    <h2 className="text-lg tracking-[-0.01em] text-ink">{report.next_step.title}</h2>
                    <p className="mt-1 text-[13px] text-muted">{report.next_step.text}</p>
                </div>
                <div className="flex shrink-0 gap-3">
                    <Button variant="neutral" to={`${base}/${next.index + 1}`}>
                        Review {report.mode === 'question' ? `question ${next.index + 1}` : next.title}
                    </Button>
                    <Button to={`/practice/${report.session_id}/mic-check`} state={{ focus: report.focus }}>
                        Start focused practice
                    </Button>
                </div>
            </section>
        </>
    );
}

/** The line under each section or question in the table. */
function partDetail(mode, part) {
    const range = `${stamp(part.start_ms)}–${stamp(part.end_ms)}`;
    if (mode === 'question') return `Question ${part.index + 1} · ${range}`;
    if (mode === 'memorized') {
        const recalled = part.key_points.filter((point) => point.recalled).length;
        const cues = part.cue_openings ? `${part.cue_openings} cue opening${part.cue_openings === 1 ? '' : 's'}` : 'No cues';
        return `${recalled}/${part.key_points.length} key points · target ${clock(part.plan_ms)} · ${cues} · ${range}`;
    }
    const first = part.slides[0]?.number;
    const last = part.slides.at(-1)?.number;
    const slides = first === last ? `Slide ${first}` : `Slides ${first} to ${last}`;
    return `${slides} · ${part.note} · ${range}`;
}

/** Visual outlines: every slide with the time spent on it. Click one to open its section. */
function SlideStrip({ report }) {
    const slides = report.parts.flatMap((part) => part.slides.map((slide) => ({ ...slide, part: part.index })));
    return (
        <section className="mt-4 rounded-card border border-divider bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg tracking-[-0.01em] text-ink">Every slide at a glance · time spoken</h2>
                <p className="text-xs text-muted">Slides aren’t graded. Open a section to see its score, transcript and audio.</p>
            </div>
            <ol className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-3">
                {slides.map((slide) => (
                    <li key={slide.number}>
                        <Link
                            to={`/practice/${report.session_id}/report/${slide.part + 1}`}
                            className="block rounded-md hover:opacity-80"
                            aria-label={`Slide ${slide.number}: ${slide.title}, ${clock(slide.end_ms - slide.start_ms)}`}
                        >
                            <span className="relative block aspect-video overflow-hidden rounded-md border border-divider bg-brand-soft">
                                {slide.image_url ? (
                                    <img src={slide.image_url} alt="" className="size-full object-cover" />
                                ) : (
                                    <span className="flex size-full items-end px-1.5 pt-5 pb-1.5">
                                        <span className="w-full truncate font-display text-[9px] text-brand-dark">{slide.title}</span>
                                    </span>
                                )}
                                <span className="absolute top-[3px] left-[3px] rounded bg-brand/80 px-1.5 text-[10px] font-semibold text-white">
                                    {slide.number}
                                </span>
                            </span>
                            <span className="mt-1 block text-center text-xs text-muted tabular-nums">
                                {clock(slide.end_ms - slide.start_ms)}
                            </span>
                        </Link>
                    </li>
                ))}
            </ol>
        </section>
    );
}
