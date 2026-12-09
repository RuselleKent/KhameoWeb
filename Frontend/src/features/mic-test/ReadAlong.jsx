// FRONTEND ONLY: no backend. The passage to read during the microphone test. While the test runs, the words
// light up at a normal reading pace as long as you're speaking, so you know where you should be.

import { cn } from '../../lib/utils';
import { PASSAGE_WORDS } from './voiceTest';

/** <ReadAlong phase="testing" wordIndex={7} /> — `wordIndex` words are already read. */
export default function ReadAlong({ phase, wordIndex }) {
    const reading = phase === 'testing';

    return (
        <p className="mx-auto mt-2 max-w-[560px] font-display text-lg leading-relaxed text-ink">
            {PASSAGE_WORDS.map((word, index) => {
                const read = phase === 'done' || (reading && index < wordIndex);
                const current = reading && index === wordIndex;
                return (
                    <span key={index}>
                        <span
                            aria-current={current ? 'true' : undefined}
                            className={cn(
                                'rounded px-0.5 transition-colors duration-150',
                                reading && !read && !current && 'text-muted/60',
                                read && reading && 'text-brand',
                                current && 'bg-brand-soft text-brand-dark',
                            )}
                        >
                            {word}
                        </span>{' '}
                    </span>
                );
            })}
        </p>
    );
}