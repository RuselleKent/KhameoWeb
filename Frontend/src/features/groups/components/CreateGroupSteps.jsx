// FRONTEND ONLY: no backend yet. The five-step bar at the top of "Create group".

import { cn } from '../../../lib/utils';

const CREATE_GROUP_STEPS = ['Basics', 'Type and access', 'Rules', 'Default settings', 'Coaches'];

/** `current` is the 0-based step being shown. */
export default function CreateGroupSteps({ current }) {
    return (
        <ol className="grid grid-cols-5 gap-3">
            {CREATE_GROUP_STEPS.map((label, index) => (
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