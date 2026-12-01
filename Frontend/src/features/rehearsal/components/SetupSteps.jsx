// FRONTEND ONLY: no backend yet. The seven-step bar at the top of the lobby (steps 1–5 are the session
// setup, which isn't built yet, so they're shown as done but can't be opened).

import { cn } from '../../../lib/utils';

const STEPS = ['Basics', 'Criteria', 'Delivery', 'Content', 'Review & publish', 'Assign parts', 'Review & start'];

/** `current` is the 0-based step being shown. */
export default function SetupSteps({ current }) {
    return (
        <ol className="grid grid-cols-7 gap-2">
            {STEPS.map((label, index) => (
                <li key={label} aria-current={index === current ? 'step' : undefined}>
                    <span
                        className={cn(
                            'block h-[3px] rounded-full',
                            index === current ? 'bg-accent' : index < current ? 'bg-brand-dark' : 'bg-divider',
                        )}
                    />
                    <span
                        className={cn(
                            'mt-2 block text-xs',
                            index === current && 'font-semibold text-ink',
                            index < current && 'text-brand',
                            index > current && 'text-muted',
                        )}
                    >
                        {index + 1}. {label}
                    </span>
                </li>
            ))}
        </ol>
    );
}