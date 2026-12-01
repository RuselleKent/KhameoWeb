// FRONTEND ONLY: no backend yet. Setup step 3 (/rehearsal/new/setup/delivery): Guided (with a goal)
// or Practice question.

import { Check } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';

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

export default function DeliveryStep() {
    const { draft, change } = useOutletContext();
    const { method, goal } = draft.delivery;

    function setDelivery(update) {
        change({ delivery: { ...draft.delivery, ...update } });
    }

    return (
        <Panel title="Delivery method" subtitle="How will you deliver your presentation?">
            <div role="radiogroup" aria-label="Delivery method" className="mt-4 grid grid-cols-2 items-stretch gap-4">
                <MethodCard
                    selected={method === 'guided'}
                    onSelect={() => setDelivery({ method: 'guided' })}
                    title="Guided"
                    description="You have material to follow."
                >
                    <p className="mt-4 text-xs text-ink">Goal</p>
                    <div role="radiogroup" aria-label="Goal" className="mt-2 grid grid-cols-2 gap-3">
                        {GOALS.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                role="radio"
                                aria-checked={method === 'guided' && goal === item.id}
                                onClick={() => setDelivery({ method: 'guided', goal: item.id })}
                                className={cn(
                                    'rounded-xl border p-4 text-left transition-colors',
                                    method === 'guided' && goal === item.id
                                        ? 'border-brand bg-brand-soft'
                                        : 'border-line hover:bg-canvas',
                                )}
                            >
                                <span className="block text-sm font-semibold text-ink">{item.title}</span>
                                <span className="mt-1 block text-xs text-muted">{item.description}</span>
                            </button>
                        ))}
                    </div>
                    <p className="mt-3 text-xs text-muted">
                        AI splits your upload into sections. You can reorder them on the next step.
                    </p>
                </MethodCard>

                <MethodCard
                    selected={method === 'practice'}
                    onSelect={() => setDelivery({ method: 'practice' })}
                    title="Practice question"
                    description="Practice answering on the spot."
                >
                    <p className="mt-2 text-xs text-muted">
                        Add a topic. AI writes practice questions, or you type your own. You get a 3-second countdown
                        before each answer.
                    </p>
                </MethodCard>
            </div>
        </Panel>
    );
}

/** Big card with a round check in the corner. Its extra content always shows; the border marks the pick. */
function MethodCard({ selected, onSelect, title, description, children }) {
    return (
        <div className={cn('rounded-xl border p-4', selected ? 'border-brand' : 'border-line')}>
            <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={onSelect}
                className="flex w-full items-start justify-between gap-3 text-left"
            >
                <span>
                    <span className="block text-base font-semibold text-ink">{title}</span>
                    <span className="mt-1 block text-xs text-ink">{description}</span>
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
            {children}
        </div>
    );
}