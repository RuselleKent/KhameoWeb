// FRONTEND ONLY: no backend yet. "Create group", step 1 of 5 (/groups/new): name, description,
// category, cover image, and whether the group is private or public.
// Answers are kept by groupDraft.js; nothing is sent until the last step (createGroup in groups.api.js).
// Steps 2–5 aren't built yet: Continue opens a placeholder for step 2.

import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { cn } from '../../../../lib/utils';
import CoverPicker from '../../components/CoverPicker';
import CreateGroupSteps from '../../components/CreateGroupSteps';
import Panel from '../../components/Panel';
import { basicsErrors, CATEGORIES, getCover, loadDraft, saveDraft, setCover } from './groupDraft';

const PRIVACY_OPTIONS = [
    { id: 'private', title: 'Private', description: 'Invite code or link. Hidden from discovery.' },
    { id: 'public', title: 'Public', description: 'Appears in discovery. Open or by approval.' },
];

export default function CreateGroupBasics() {
    const navigate = useNavigate();
    const [draft, setDraft] = useState(loadDraft);
    const [cover, setCoverState] = useState(getCover);
    // Errors show after the first Continue, then update as the fields change.
    const [tried, setTried] = useState(false);

    const errors = tried ? basicsErrors(draft) : {};

    function change(update) {
        setDraft((current) => {
            const next = { ...current, ...update };
            saveDraft(next);
            return next;
        });
    }

    function changeCover(file) {
        setCover(file);
        setCoverState(file);
    }

    function next() {
        setTried(true);
        if (Object.keys(basicsErrors(draft)).length > 0) return;
        saveDraft(draft);
        navigate('/groups/new/access');
    }

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Create group · Khameo</title>

            <p className="text-xs text-muted">
                <Link to="/groups" className="hover:text-ink">
                    Groups
                </Link>
                {' / Create group'}
            </p>
            <h1 className="mt-1 text-[32px] leading-tight text-ink">Create group</h1>

            <div className="mt-5">
                <CreateGroupSteps current={0} />
            </div>

            <div className="mt-5 grid grid-cols-[1fr_400px] items-start gap-4">
                <Panel
                    title="Basics"
                    subtitle="Any Host can create a public group. Private groups are for verified institutions and organizations."
                >
                    <div className="mt-5 space-y-5">
                        <Input
                            label="Group name"
                            value={draft.name}
                            onChange={(event) => change({ name: event.target.value })}
                            error={errors.name}
                            maxLength={80}
                        />
                        <Input
                            label="Description"
                            value={draft.description}
                            onChange={(event) => change({ description: event.target.value })}
                            error={errors.description}
                            maxLength={300}
                        />
                        <label className="block">
                            <span className="text-sm font-semibold text-ink">Category</span>
                            <select
                                value={draft.category}
                                onChange={(event) => change({ category: event.target.value })}
                                className="mt-1.5 h-[54px] w-full rounded-xl border border-field-filled bg-white px-4 text-base text-ink outline-none focus:border-brand"
                            >
                                {CATEGORIES.map((category) => (
                                    <option key={category}>{category}</option>
                                ))}
                            </select>
                        </label>
                        <CoverPicker file={cover} onChange={changeCover} />
                    </div>
                </Panel>

                <div className="space-y-4">
                    <Panel title="Type and access">
                        <div role="radiogroup" aria-label="Group type" className="mt-4 grid grid-cols-2 gap-3">
                            {PRIVACY_OPTIONS.map((option) => {
                                const selected = draft.privacy === option.id;
                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        onClick={() => change({ privacy: option.id })}
                                        className={cn(
                                            'rounded-xl border p-3 text-left transition-colors',
                                            selected
                                                ? 'border-accent bg-accent-soft'
                                                : 'border-divider bg-white hover:border-line',
                                        )}
                                    >
                                        <span className="block text-sm font-semibold text-ink">{option.title}</span>
                                        <span className="mt-0.5 block text-xs text-muted">{option.description}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <div className="mt-4 flex gap-2 rounded-xl bg-accent-soft p-3 text-xs">
                            <TriangleAlert aria-hidden="true" className="size-4 shrink-0 text-[#B84A0F]" />
                            <div>
                                <p className="font-semibold text-[#B84A0F]">Group type cannot be changed later</p>
                                <p className="mt-0.5 text-muted">Choose carefully before you continue.</p>
                            </div>
                        </div>
                    </Panel>

                    <div className="flex gap-2">
                        <Button to="/groups" variant="neutral" size="sm">
                            Back
                        </Button>
                        <Button variant="accent" size="sm" onClick={next}>
                            Continue
                        </Button>
                    </div>
                </div>
            </div>
        </section>
    );
}