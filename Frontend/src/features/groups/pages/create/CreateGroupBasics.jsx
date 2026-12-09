// "Create group", step 1 (/groups/new): name, description, category, cover image, and whether the group is
// private or public. Private groups (verified Hosts only) belong to an institution or company, so they ask
// for its name; public groups are always community groups. Answers are kept by groupDraft.js; nothing is
// sent until the Rules step (CreateGroupRules, createGroup() in groups.api.js).

import { useState } from 'react';
import { Building2, Lock, TriangleAlert, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import FieldError from '../../../../components/ui/FieldError';
import Input from '../../../../components/ui/Input';
import { useAuth } from '../../../../hooks/useAuth';
import { cn } from '../../../../lib/utils';
import CoverPicker from '../../components/CoverPicker';
import CreateGroupSteps from '../../components/CreateGroupSteps';
import Panel from '../../components/Panel';
import {
    basicsErrors,
    CATEGORIES,
    getCover,
    LAUNCH_MEMBERS,
    loadDraft,
    saveDraft,
    setCover,
} from './groupDraft';

const PRIVACY_OPTIONS = [
    {
        id: 'public',
        title: 'Public',
        description: 'A community group. Listed in Explore once it has members.',
        Icon: Users,
    },
    {
        id: 'private',
        title: 'Private',
        description: 'For an institution or company. Invite code or link only.',
        Icon: Building2,
    },
];

export default function CreateGroupBasics() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const verifiedHost = user?.host_status === 'verified';
    const [draft, setDraft] = useState(loadDraft);
    const [cover, setCoverState] = useState(getCover);
    // Errors show after the first Continue, then update as the fields change.
    const [tried, setTried] = useState(false);

    const errors = tried ? basicsErrors(draft, verifiedHost) : {};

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
        if (Object.keys(basicsErrors(draft, verifiedHost)).length > 0) return;
        saveDraft(draft);
        navigate('/groups/new/rules');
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
                <CreateGroupSteps current={0} privacy={draft.privacy} />
            </div>

            <div className="mt-5 grid items-start gap-4 lg:grid-cols-[1fr_400px]">
                <Panel
                    title="Basics"
                    subtitle="Anyone can start a public community group. Private groups are for verified Hosts of an institution or company."
                >
                    <div className="mt-5 space-y-5">
                        <Input
                            label="Group name"
                            value={draft.name}
                            onChange={(event) => change({ name: event.target.value })}
                            error={errors.name}
                            maxLength={40}
                        />
                        <Input
                            label="Description"
                            value={draft.description}
                            onChange={(event) => change({ description: event.target.value })}
                            error={errors.description}
                            maxLength={1000}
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
                            {PRIVACY_OPTIONS.map(({ id, title, description, Icon }) => {
                                const selected = draft.privacy === id;
                                const locked = id === 'private' && !verifiedHost;
                                return (
                                    <button
                                        key={id}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        aria-disabled={locked || undefined}
                                        onClick={() => !locked && change({ privacy: id })}
                                        className={cn(
                                            'rounded-xl border p-3 text-left transition-colors',
                                            selected
                                                ? 'border-accent bg-accent-soft'
                                                : 'border-divider bg-white hover:border-line',
                                            locked && 'cursor-not-allowed opacity-60 hover:border-divider',
                                        )}
                                    >
                                        <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                                            {locked ? (
                                                <Lock aria-hidden="true" className="size-4 text-muted" />
                                            ) : (
                                                <Icon aria-hidden="true" className="size-4 text-brand" />
                                            )}
                                            {title}
                                        </span>
                                        <span className="mt-1 block text-xs text-muted">{description}</span>
                                        {locked && (
                                            <span className="mt-1.5 block text-[11px] font-semibold text-[#B84A0F]">
                                                Verified Hosts only
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                        {errors.privacy && <FieldError className="mt-2">{errors.privacy}</FieldError>}

                        {draft.privacy === 'private' ? (
                            <div className="mt-4">
                                <Input
                                    label="Institution or company name"
                                    value={draft.organization}
                                    onChange={(event) => change({ organization: event.target.value })}
                                    error={errors.organization}
                                    maxLength={120}
                                    placeholder="e.g. ACLC College of Sta. Maria, Acme Corp."
                                    hint="Shown under the group’s name on its banner and invites."
                                />
                            </div>
                        ) : (
                            <div className="mt-4 rounded-xl bg-brand-soft p-3 text-xs">
                                <p className="font-semibold text-brand">Community group</p>
                                <p className="mt-0.5 text-muted">
                                    Public groups are community groups. They go live in Explore once{' '}
                                    {LAUNCH_MEMBERS} members join with your invite link.
                                </p>
                            </div>
                        )}

                        {!verifiedHost && (
                            <p className="mt-3 text-xs text-muted">
                                Want a private group for your institution or company?{' '}
                                {user?.host_status === 'pending' ? (
                                    <Link to="/host-status" className="font-semibold text-brand hover:underline">
                                        Your Host application is being reviewed
                                    </Link>
                                ) : (
                                    <Link to="/host-application" className="font-semibold text-brand hover:underline">
                                        Apply to be a verified Host
                                    </Link>
                                )}
                                .
                            </p>
                        )}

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
