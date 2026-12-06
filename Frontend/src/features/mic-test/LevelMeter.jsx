// FRONTEND ONLY: no backend. Bars that follow the microphone level; louder bars are darker.

import { cn } from '../../lib/utils';

/** <LevelMeter levels={[0…1, …]} /> — oldest level first. */
export default function LevelMeter({ levels }) {
    return (
        <div
            role="meter"
            aria-label="Microphone level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(levels[levels.length - 1] * 100)}
            className="mx-auto mt-5 flex h-20 max-w-[520px] items-center justify-center gap-1.5"
        >
            {levels.map((level, index) => (
                <span
                    key={index}
                    className={cn(
                        'w-2 rounded-full transition-[height] duration-75',
                        level > 0.3 ? 'bg-brand' : 'bg-brand-soft',
                    )}
                    style={{ height: `${Math.max(12, level * 100)}%` }}
                />
            ))}
        </div>
    );
}