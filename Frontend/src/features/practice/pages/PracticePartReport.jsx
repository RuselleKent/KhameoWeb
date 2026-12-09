// FRONTEND ONLY: Laravel isn't connected yet (report.api.js answers from report.mock.js). Solo Practice · the
// report for one section or question (/practice/:sessionId/report/:part, :part counts from 1):
// - Its score, headline and the four pillars (with the weights they're scored by)
// - Memorized script: which key points you recalled, and where you opened a cue
// - Visual outlines: the section's slides with the time spent on each; select one to hear it
// - Its stretch of the recording (stream-only), the transcript with fillers and flags, and the coach's notes
// - What worked, what to improve, one drill, and Previous / Next

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import { PillarBar, ReportHeader, ReportLoader } from '../report/ReportFrame';
import { clock, partWord, stamp, versusPlan } from '../report/reportText';
import StreamPlayer from '../report/StreamPlayer';
import Transcript from '../report/Transcript';

export default function PracticePartReport() {
    const { part } = useParams();
    return (
        <ReportLoader>
            {(report) => {
                const index = Number(part) - 1;
                if (!Number.isInteger(index) || !report.parts[index]) {
                    return <Navigate to={`/practice/${report.session_id}/report`} replace />;
                }
                // A new part starts fresh (its own player, first slide).
                return <PartReport key={index} report={report} index={index} />;
            }}
        </ReportLoader>
    );
}

function PartReport({ report, index }) {
    const player = useRef(null);
    const part = report.parts[index];
    const base = `/practice/${report.session_id}/report`;
    const used = part.end_ms - part.start_ms;
    const plan = versusPlan(used, part.plan_ms);
    const difference = Math.abs(used - part.plan_ms);
    const previous = report.parts[index - 1];
    const next = report.parts[index + 1];
    const word = partWord(report.mode);
    const Word = partWord(report.mode, { capital: true });
    const isQuestion = report.mode === 'question';
    const [slideAt, setSlideAt] = useState(0);

    const fillerMarkers = part.transcript
        .filter((line) => line.marks.some((mark) => mark.kind === 'filler'))
        .map((line) => ({ at_ms: line.at_ms, kind: 'filler', label: 'Filler word' }));
    const slideMarkers = part.slides.map((slide) => ({ at_ms: slide.start_ms, kind: 'slide', label: `${slide.number}` }));

    function playAt(ms) {
        player.current?.playAt(ms);
        const slide = part.slides.findIndex((item) => ms >= item.start_ms && ms < item.end_ms);
        if (slide >= 0) setSlideAt(slide);
    }

    const eyebrow = isQuestion
        ? `Question ${index + 1} of ${report.parts.length} · ${part.title}`
        : report.mode === 'memorized'
          ? `Section ${index + 1} of ${report.parts.length} · ${part.key_points.length} key points · script hidden`
          : `Section ${index + 1} of ${report.parts.length} · ${slideRange(part)}`;

    return (
        <>
            <title>{`${part.title} · Report · ${report.title} · Khameo`}</title>
            <ReportHeader report={report} part={index} />

            <ol className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3" aria-label={`${Word} reports`}>
                {report.parts.map((item) => {
                    const here = item.index === index;
                    return (
                        <li key={item.index}>
                            <Link
                                to={`${base}/${item.index + 1}`}
                                aria-current={here ? 'page' : undefined}
                                className={cn(
                                    'block h-full rounded-[10px] border px-4 py-3',
                                    here ? 'border-brand bg-brand-soft' : 'border-divider bg-white hover:border-brand/40',
                                )}
                            >
                                <span className="block truncate text-sm font-semibold text-ink">
                                    {item.index + 1} {item.title}
                                </span>
                                <span className="mt-1.5 block text-xs text-muted">
                                    {item.score}/100 · {isQuestion ? stamp(item.end_ms - item.start_ms) : clock(item.end_ms - item.start_ms)} ·
                                    Review →
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ol>

            <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-sm font-semibold text-brand">{eyebrow}</p>
                    <h2 className="mt-1 text-[28px] leading-tight tracking-[-0.02em] text-ink">{part.question ?? part.title}</h2>
                </div>
                <p className="text-[13px] text-muted tabular-nums">
                    {stamp(part.start_ms)}–{stamp(part.end_ms)} · {clock(used)} of {clock(part.plan_ms)}
                    {plan.state !== 'on' && ` · ${clock(difference)} ${used > part.plan_ms ? 'over' : 'under'}`}
                </p>
            </div>

            <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                <div className="space-y-4">
                    <section className="flex gap-6 rounded-card border border-divider bg-white p-5">
                        <div className="shrink-0">
                            <p className="font-display text-[48px] leading-none text-ink">{part.score}</p>
                            <p className="mt-2 text-xs text-muted">out of 100</p>
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-lg leading-tight tracking-[-0.01em] text-ink">{part.headline}</h3>
                            <p className="mt-2 text-[13px] text-ink">{part.summary}</p>
                            {part.change !== null && part.change !== 0 && (
                                <p
                                    className={cn(
                                        'mt-2 text-xs font-semibold',
                                        part.change > 0 ? 'text-success' : 'text-[#B84A0F]',
                                    )}
                                >
                                    {part.change > 0 ? `+${part.change}` : part.change} from your last attempt
                                </p>
                            )}
                        </div>
                    </section>

                    <section className="rounded-card border border-divider bg-white p-5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-lg tracking-[-0.01em] text-ink">
                                {isQuestion ? 'Communication rubric' : `${Word} evaluation`}
                            </h3>
                            <p className="text-xs text-muted">
                                {isQuestion
                                    ? 'Your criteria for this practice · equal weight'
                                    : `Weighted · Content ${report.weights.content}, Delivery ${report.weights.delivery}, Structure ${report.weights.structure}, Engagement ${report.weights.engagement}`}
                            </p>
                        </div>
                        <div className="mt-4 space-y-4">
                            {part.pillars.map((pillar) => (
                                <PillarBar key={pillar.id} pillar={pillar} />
                            ))}
                        </div>
                        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-divider pt-4">
                            <Metric label="Pace" value={`${part.metrics.pace_wpm} wpm`} detail="Target 130 to 160" />
                            <Metric
                                label="Filler words"
                                value={part.metrics.filler_words}
                                detail={`${part.metrics.filler_per_min} per min`}
                            />
                            <Metric
                                label="Pauses"
                                value={part.metrics.pauses}
                                detail={`Longest ${(part.metrics.longest_pause_ms / 1000).toFixed(1)} s`}
                            />
                        </dl>
                    </section>

                    {report.mode === 'memorized' && <KeyPoints part={part} />}

                    <section className="rounded-card bg-brand-soft p-5">
                        <h3 className="text-lg tracking-[-0.01em] text-ink">
                            {isQuestion ? 'Try this in your next response' : 'Tips for your next practice'}
                        </h3>
                        <p className="mt-2 text-sm text-ink">{part.tip.text}</p>
                        <p className="mt-3 text-xs text-muted">{part.tip.drill}</p>
                        <Button
                            className="mt-4 w-full"
                            to={`/practice/${report.session_id}/mic-check`}
                            // The microphone test shows this tip under "Focus your next rehearsal".
                            state={{ focus: [{ title: part.title, text: `${part.tip.text} ${part.tip.drill}` }] }}
                        >
                            {isQuestion ? 'Retry question' : `Practice this ${word}`}
                        </Button>
                    </section>
                </div>

                <div className="space-y-4">
                    {report.mode === 'visual' && part.slides.length > 0 && (
                        <SlidePreview part={part} current={slideAt} onPick={(slide) => playAt(part.slides[slide].start_ms)} />
                    )}

                    <section className="rounded-card border border-divider bg-white p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-lg tracking-[-0.01em] text-ink">
                                {isQuestion ? 'Response recording' : `${Word} recording`}
                            </h3>
                            <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                                Session playback
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                            Session segment {stamp(part.start_ms)}–{stamp(part.end_ms)} · {clock(used)} · Audio only
                        </p>
                        <StreamPlayer
                            ref={player}
                            className="mt-4"
                            url={report.audio.url}
                            from={part.start_ms}
                            to={part.end_ms}
                            label={part.title}
                            markers={[...slideMarkers, ...fillerMarkers]}
                            speed
                        />
                        <p className="mt-3 flex flex-wrap gap-x-4 text-xs text-muted">
                            {fillerMarkers.length > 0 && (
                                <span className="inline-flex items-center gap-1.5">
                                    <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                                    Filler word
                                </span>
                            )}
                            {slideMarkers.length > 0 && <span>| Slide change</span>}
                            {report.mode === 'memorized' && (
                                <span>
                                    Recall: {part.key_points.filter((point) => point.recalled).length} of{' '}
                                    {part.key_points.length} key points ·{' '}
                                    {part.cue_openings ? `${part.cue_openings} cue opening${part.cue_openings === 1 ? '' : 's'}` : 'No cues'}
                                </span>
                            )}
                            <span>Transcript timestamps use session time.</span>
                        </p>

                        <div className="mt-6 border-t border-divider pt-5">
                            <Transcript lines={part.transcript} showSlides={report.mode === 'visual'} onPlay={playAt} />
                        </div>
                    </section>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Moment
                            icon={Check}
                            title="What worked"
                            moment={part.what_worked}
                            onPlay={playAt}
                            className="text-brand"
                        />
                        <Moment
                            icon={ArrowUpRight}
                            title="What to improve"
                            moment={part.what_to_improve}
                            onPlay={playAt}
                            className="text-[#B84A0F]"
                        />
                    </div>
                </div>
            </div>

            <nav
                aria-label={`${Word} navigation`}
                className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-5"
            >
                <Button variant="neutral" to={base}>
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    Overall report
                </Button>
                <p className="text-[13px] text-muted">{next ? `Next: ${next.title}` : `This is the last ${word}`}</p>
                <div className="flex gap-3">
                    <Button variant="neutral" to={previous ? `${base}/${index}` : undefined} disabled={!previous}>
                        <ArrowLeft aria-hidden="true" className="size-4" />
                        Previous {word}
                    </Button>
                    <Button to={next ? `${base}/${index + 2}` : undefined} disabled={!next}>
                        Next {word}
                        <ArrowRight aria-hidden="true" className="size-4" />
                    </Button>
                </div>
            </nav>
        </>
    );
}

function slideRange(part) {
    const first = part.slides[0]?.number;
    const last = part.slides.at(-1)?.number;
    return first === last ? `Slide ${first}` : `Slides ${first} to ${last}`;
}

function Metric({ label, value, detail }) {
    return (
        <div>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-1 font-display text-lg leading-none text-ink">{value}</dd>
            <dd className="mt-1 text-[11px] text-muted">{detail}</dd>
        </div>
    );
}

/** Memorized script: the key points, recalled or not, and where a cue was opened. */
function KeyPoints({ part }) {
    const recalled = part.key_points.filter((point) => point.recalled).length;
    return (
        <section className="rounded-card border border-divider bg-white p-5">
            <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-base text-ink">Key points recall</h3>
                <p className="text-xs text-muted">
                    {recalled} of {part.key_points.length} ·{' '}
                    {part.cue_openings ? `${part.cue_openings} cue opening${part.cue_openings === 1 ? '' : 's'}` : 'No cues'}
                </p>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
                {part.key_points.map((point) => (
                    <li
                        key={point.text}
                        className={cn(
                            'rounded-md px-2 py-1 text-xs font-semibold',
                            point.recalled
                                ? 'bg-brand-soft text-brand'
                                : point.cue_opened
                                  ? 'bg-accent-soft text-[#B84A0F]'
                                  : 'bg-canvas text-muted line-through',
                        )}
                    >
                        {point.recalled ? '✓ ' : point.cue_opened ? 'Cue · ' : ''}
                        {point.text}
                        <span className="sr-only">
                            {point.recalled ? ' (recalled)' : point.cue_opened ? ' (cue opened)' : ' (missed)'}
                        </span>
                    </li>
                ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Recall is based on key-point coverage, not word-for-word similarity.</p>
        </section>
    );
}

/** Visual outlines: the selected slide, and the section's slides with their times and scores. */
function SlidePreview({ part, current, onPick }) {
    const slide = part.slides[current] ?? part.slides[0];
    return (
        <section className="rounded-card border border-divider bg-white p-5">
            <h3 className="text-lg tracking-[-0.01em] text-ink">Slide preview</h3>
            <div className="relative mt-4 flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-[#E8E8E6]">
                {slide.image_url ? (
                    <img src={slide.image_url} alt={`Slide ${slide.number}: ${slide.title}`} className="size-full object-contain" />
                ) : (
                    <p className="px-6 text-center font-display text-2xl text-brand-dark">{slide.title}</p>
                )}
                <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs text-ink">
                    Slide {slide.number} · {slide.title} · {stamp(slide.start_ms)} to {stamp(slide.end_ms)}
                </span>
            </div>
            <ol className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3" aria-label="Slides in this section">
                {part.slides.map((item, index) => (
                    <li key={item.number}>
                        <button
                            type="button"
                            onClick={() => onPick(index)}
                            aria-current={index === current ? 'true' : undefined}
                            aria-label={`Slide ${item.number}: ${item.title}. Play from ${stamp(item.start_ms)}`}
                            className="block w-full text-left"
                        >
                            <span
                                className={cn(
                                    'relative block aspect-video overflow-hidden rounded-md border bg-brand-soft',
                                    index === current ? 'border-2 border-accent' : 'border-divider hover:border-brand/50',
                                )}
                            >
                                {item.image_url ? (
                                    <img src={item.image_url} alt="" className="size-full object-cover" />
                                ) : (
                                    <span className="flex size-full items-end px-1.5 pt-5 pb-1.5">
                                        <span className="w-full truncate font-display text-[9px] text-brand-dark">{item.title}</span>
                                    </span>
                                )}
                                <span className="absolute top-[3px] left-[3px] rounded bg-brand/80 px-1.5 text-[10px] font-semibold text-white">
                                    {item.number}
                                </span>
                            </span>
                            <span className="mt-1 flex justify-between text-xs text-muted tabular-nums">
                                <span>{clock(item.end_ms - item.start_ms)}</span>
                                <span>{item.score}</span>
                            </span>
                        </button>
                    </li>
                ))}
            </ol>
            <p className="mt-3 text-xs text-muted">
                Each slide keeps its time, transcript and audio; the section is scored as a whole.
            </p>
        </section>
    );
}

/** "What worked · 00:42" / "What to improve · 01:18", with the moment playable. */
function Moment({ icon: Icon, title, moment, onPlay, className }) {
    return (
        <section className="rounded-card border border-divider bg-white p-5">
            <h3 className={cn('flex items-center gap-1.5 text-sm font-semibold', className)}>
                <Icon aria-hidden="true" className="size-4" />
                {title} ·{' '}
                <button
                    type="button"
                    onClick={() => onPlay(moment.at_ms)}
                    className="tabular-nums hover:underline"
                    aria-label={`Play from ${stamp(moment.at_ms)}`}
                >
                    {stamp(moment.at_ms)}
                </button>
            </h3>
            <p className="mt-2 text-sm text-ink">{moment.text}</p>
        </section>
    );
}
