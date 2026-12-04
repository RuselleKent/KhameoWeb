// Step 3 of "Create a group activity": Guided (visual or memorized) or Practice question. Saved with the activity.

import { Check } from 'lucide-react';
import { cn } from '../../../../../lib/utils';
import Panel from '../../../components/Panel';

const GOALS = [
    {
        id: 'visual',
        title: 'Rehearse with visual outlines',
        description: 'Upload your slides or outline. They guide you while you speak.',
    },
    {
        id: 'script',
        title: 'Memorize scripts',
        description: 'Upload your script. Only the section titles show while you speak.',
    },
];

/** Guided (follow material) or Practice question (answer on the spot). */
export default function DeliveryStep({ activity, change }) {
    const { method, goal } = activity.delivery;

    function setDelivery(update) {
        change({ delivery: { ...activity.delivery, ...update } });
    }

    return (
        <Panel title="Delivery method" subtitle="How will members deliver this activity?">
            <div role="radiogroup" aria-label="Delivery method" className="mt-4 grid grid-cols-2 items-start gap-4">
                <MethodCard
                    selected={method === 'guided'}
                    onSelect={() => setDelivery({ method: 'guided' })}
                    title="Guided"
                    description="Members follow material while they speak."
                >
                    <p className="mt-4 text-sm text-ink">Goal</p>
                    <div role="radiogroup" aria-label="Goal" className="mt-2 grid grid-cols-2 gap-3">
                        {GOALS.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                role="radio"
                                aria-checked={goal === item.id}
                                onClick={() => setDelivery({ goal: item.id })}
                                className={cn(
                                    'rounded-xl border p-4 text-left transition-colors',
                                    goal === item.id ? 'border-brand bg-brand-soft' : 'border-divider hover:border-line',
                                )}
                            >
                                <span className="block text-sm font-semibold text-ink">{item.title}</span>
                                <span className="mt-1 block text-xs text-muted">{item.description}</span>
                            </button>
                        ))}
                    </div>
                    <p className="mt-3 text-xs text-muted">Your upload is split into sections. You can rename and reorder them on the next step.</p>
                </MethodCard>

                <MethodCard
                    selected={method === 'practice'}
                    onSelect={() => setDelivery({ method: 'practice' })}
                    title="Practice question"
                    description="Members answer on the spot. No live rehearsal or lobby in groups."
                >
                    <p className="mt-3 text-xs text-muted">
                        Add a topic. AI writes practice questions, or you type your own. You get a 3-second countdown
                        before each answer.
                    </p>
                </MethodCard>
            </div>
        </Panel>
    );
}

/** Big selectable card with a check circle in the corner. Its extra content shows when selected. */
function MethodCard({ selected, onSelect, title, description, children }) {
    return (
        <div className={cn('rounded-xl border p-4', selected ? 'border-brand' : 'border-divider')}>
            <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={onSelect}
                className="flex w-full items-start justify-between gap-3 text-left"
            >
                <span>
                    <span className="block text-base font-semibold text-ink">{title}</span>
                    <span className="mt-1 block text-xs text-muted">{description}</span>
                </span>
                <span
                    aria-hidden="true"
                    className={cn(
                        'grid size-6 shrink-0 place-items-center rounded-full border-2',
                        selected ? 'border-brand bg-brand text-white' : 'border-line',
                    )}
                >
                    {selected && <Check className="size-3.5" />}
                </span>
            </button>
            {selected && children}
        </div>
    );
}