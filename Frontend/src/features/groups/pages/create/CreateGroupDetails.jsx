// "Create group", step 2 of 2 (/groups/new/details): a school or a community, the school's name, then
// "Create group" sends everything with createGroup() in groups.api.js (docs/api-groups.md section 8).
// The new group opens on its Overview; its rules, welcome screen and staff link are in History & settings.

import { useState } from 'react';
import { GraduationCap, Mic } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { useAuth } from '../../../../hooks/useAuth';
import { getFieldErrors } from '../../../../lib/apiErrors';
import { cn } from '../../../../lib/utils';
import CreateGroupSteps from '../../components/CreateGroupSteps';
import Panel from '../../components/Panel';
import { createGroup } from '../../groups.api';
import { basicsErrors, clearDraft, getCover, loadDraft, saveDraft } from './groupDraft';

const KIND_OPTIONS = [
    {
        id: 'school',
        title: 'School',
        description: 'A class, department or school club. Shows the school’s name.',
        Icon: GraduationCap,
    },
    { id: 'community', title: 'Community', description: 'Speakers who practise together outside school.', Icon: Mic },
];

export default function CreateGroupDetails() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [draft, setDraft] = useState(loadDraft);
    const [creating, setCreating] = useState(false);
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');

    // Step 1 isn't done (opened this page directly): go back to it.
    if (Object.keys(basicsErrors(draft)).length > 0) {
        return <Navigate to="/groups/new" replace />;
    }

    function change(update) {
        setDraft((current) => {
            const next = { ...current, ...update };
            saveDraft(next);
            return next;
        });
    }

    const organizationMissing = draft.kind === 'school' && !draft.organization.trim();

    async function create() {
        setCreating(true);
        setErrors({});
        setFailure('');
        try {
            const { id } = await createGroup(draft, getCover());
            clearDraft();
            navigate(`/groups/${id}`);
        } catch (error) {
            const fieldErrors = getFieldErrors(error);
            setErrors(fieldErrors);
            setFailure(
                error.response?.status === 403
                    ? 'Only verified Hosts can create groups.'
                    : Object.keys(fieldErrors).length
                      ? 'Check the highlighted answers. Some are on step 1.'
                      : 'Couldn’t create the group. Try again.',
            );
            setCreating(false);
        }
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
                <CreateGroupSteps current={1} />
            </div>

            <div className="mt-5 grid grid-cols-[1fr_400px] items-start gap-4">
                <Panel title="School or community" subtitle="Members see this on the group’s banner and invites.">
                    <div role="radiogroup" aria-label="School or community" className="mt-4 grid grid-cols-2 gap-3">
                        {KIND_OPTIONS.map(({ id, title, description, Icon }) => (
                            <button
                                key={id}
                                type="button"
                                role="radio"
                                aria-checked={draft.kind === id}
                                onClick={() => change({ kind: id })}
                                className={cn(
                                    'flex gap-3 rounded-xl border p-3 text-left transition-colors',
                                    draft.kind === id ? 'border-accent bg-accent-soft' : 'border-divider bg-white hover:border-line',
                                )}
                            >
                                <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" />
                                <span>
                                    <span className="block text-sm font-semibold text-ink">{title}</span>
                                    <span className="mt-0.5 block text-xs text-muted">{description}</span>
                                </span>
                            </button>
                        ))}
                    </div>

                    {draft.kind === 'school' && (
                        <div className="mt-5">
                            <Input
                                label="School name"
                                value={draft.organization}
                                onChange={(event) => change({ organization: event.target.value })}
                                error={errors.organization}
                                maxLength={120}
                                placeholder="e.g. ACLC College of Sta. Maria"
                            />
                        </div>
                    )}
                </Panel>

                <div className="space-y-4">
                    <Panel title="Your group">
                        <dl className="mt-3 divide-y divide-divider text-sm">
                            {[
                                ['Name', draft.name],
                                ['Category', draft.category],
                                ['Type', draft.privacy === 'public' ? 'Public' : 'Private'],
                                ['Primary Host', user?.display_name || user?.name || 'You'],
                            ].map(([label, value]) => (
                                <div key={label} className="flex justify-between gap-4 py-2.5">
                                    <dt className="text-muted">{label}</dt>
                                    <dd className="text-right font-semibold text-ink">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="mt-3 text-xs text-muted">
                            After you create it, set the welcome screen, rules and staff link in History & settings.
                        </p>
                    </Panel>

                    {failure && <Alert variant="error">{failure}</Alert>}

                    <div className="flex gap-2">
                        <Button to="/groups/new" variant="neutral" size="sm">
                            Back
                        </Button>
                        <Button
                            variant="accent"
                            size="sm"
                            disabled={organizationMissing}
                            loading={creating}
                            loadingText="Creating…"
                            onClick={create}
                        >
                            Create group
                        </Button>
                    </div>
                </div>
            </div>
        </section>
    );
}
