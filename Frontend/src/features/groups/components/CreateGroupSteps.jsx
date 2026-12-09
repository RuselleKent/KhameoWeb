// The step bar at the top of "Create group": Basics and Rules, then Launch for a public group
// (it needs 20 members before it's listed in Explore).

import { cn } from '../../../lib/utils';

const STEPS = {
    private: ['Basics', 'Rules'],
    public: ['Basics', 'Rules', 'Launch'],
};

/** `current` is the 0-based step being shown; `privacy` picks the steps. */
export default function CreateGroupSteps({ current, privacy = 'public' }) {
    const steps = STEPS[privacy] ?? STEPS.public;

    return (
        <ol className={cn('grid gap-3', steps.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
            {steps.map((label, index) => (
                <li key={label} aria-current={index === current ? 'step' : undefined}>
                    <span
                        className={cn(
                            'block h-[3px] rounded-full',
                            index === current ? 'bg-accent' : index < current ? 'bg-brand/40' : 'bg-divider',
                        )}
                    />
                    <span
                        className={cn(
                            'mt-2 block text-xs',
                            index === current ? 'font-semibold text-ink' : 'text-muted',
                        )}
                    >
                        {index + 1}. {label}
                    </span>
                </li>
            ))}
        </ol>
    );
}
