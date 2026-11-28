// FRONTEND ONLY: +/- number control. No backend calls.

import { Minus, Plus } from 'lucide-react';

const STEP = 5;

/** "− 30% +" control. Moves in steps of 5 between `min` and `max`. */
export default function Stepper({ value, onChange, label, min = 0, max = 100 }) {
    const buttonClass =
        'grid size-7 place-items-center rounded-full border border-line bg-white text-ink hover:bg-canvas disabled:opacity-40';

    return (
        <div className="flex items-center gap-2">
            <button
                type="button"
                aria-label={`Lower ${label}`}
                disabled={value <= min}
                onClick={() => onChange(Math.max(min, value - STEP))}
                className={buttonClass}
            >
                <Minus aria-hidden="true" className="size-3.5" />
            </button>
            <span className="w-10 text-center text-sm font-semibold text-ink tabular-nums">{value}%</span>
            <button
                type="button"
                aria-label={`Raise ${label}`}
                disabled={value >= max}
                onClick={() => onChange(Math.min(max, value + STEP))}
                className={buttonClass}
            >
                <Plus aria-hidden="true" className="size-3.5" />
            </button>
        </div>
    );
}