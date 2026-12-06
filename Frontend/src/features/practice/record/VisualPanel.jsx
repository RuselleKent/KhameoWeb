// FRONTEND ONLY: no backend calls. Recording room, Visual outlines: the current slide, as big as it fits, and every
// slide of the deck below it ("1 · Now" marks where you are). Click any slide to jump to it.

import { cn } from '../../../lib/utils';

/** `steps` and `index` come from roomSteps.js; `onGo(stepIndex)` jumps to a slide; `wide` when the transcript is folded. */
export default function VisualPanel({ session, steps, index, onGo, wide }) {
    const { section, item } = steps[index];
    const slide = session.sections[section].slides[item];
    const total = steps.length;

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex aspect-[16/8.5] w-full items-center justify-center overflow-hidden rounded-xl bg-[#E8E8E6]">
                <Slide slide={slide} large />
            </div>

            <p className="mt-4 text-[13px]">
                <span className="font-medium text-ink">All slides</span>
                <span className="ml-2 text-muted">
                    {total} {total === 1 ? 'slide' : 'slides'} · on slide {index + 1} of {total}
                </span>
            </p>
            <ol className={cn('mt-2 grid gap-2', wide ? 'grid-cols-11' : 'grid-cols-7')} aria-label="All slides">
                {steps.map((step, stepIndex) => {
                    const thumb = session.sections[step.section].slides[step.item];
                    const now = stepIndex === index;
                    return (
                        <li key={thumb.id}>
                            <button
                                type="button"
                                onClick={() => onGo(stepIndex)}
                                aria-current={now ? 'true' : undefined}
                                aria-label={`Slide ${thumb.number}: ${thumb.title}`}
                                className={cn(
                                    'relative block aspect-video w-full overflow-hidden rounded-md border bg-white',
                                    now ? 'border-2 border-brand-dark' : 'border-divider hover:border-brand/50',
                                )}
                            >
                                <Slide slide={thumb} />
                                <span
                                    className={cn(
                                        'absolute top-[3px] left-[3px] rounded px-1.5 py-px text-[10px] font-semibold',
                                        now ? 'bg-brand text-white' : 'bg-brand/80 text-white',
                                    )}
                                >
                                    {stepIndex + 1}
                                    {now && ' · Now'}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}

/** The slide's picture, or its title when there's no picture. */
function Slide({ slide, large = false }) {
    if (slide.image_url) {
        return (
            <img
                src={slide.image_url}
                alt={large ? `Slide ${slide.number}: ${slide.title}` : ''}
                className="size-full object-contain"
            />
        );
    }
    return (
        <div
            className={cn(
                'flex size-full flex-col items-center bg-brand-soft text-center',
                large ? 'justify-center p-6' : 'justify-end px-1.5 pt-5 pb-1.5',
            )}
        >
            <span className={cn('font-display text-brand-dark', large ? 'text-3xl' : 'w-full truncate text-[9px]')}>
                {slide.title}
            </span>
            {large && <span className="mt-2 text-sm text-muted">Slide {slide.number}</span>}
        </div>
    );
}