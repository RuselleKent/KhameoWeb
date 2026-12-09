// "Create group", step 2 (/groups/new/rules): the group's rules, then "Create group".
// It sends the basics with createGroup() (docs/api-groups.md section 8), then saves the rules as the group's
// welcome screen with saveWelcomeScreen() (docs/api-group-settings.md). A public group goes on to its Launch
// screen (it needs members before it's listed in Explore); a private group opens on its Overview.

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import FieldError from '../../../../components/ui/FieldError';
import { useAuth } from '../../../../hooks/useAuth';
import { getFieldErrors } from '../../../../lib/apiErrors';
import CreateGroupSteps from '../../components/CreateGroupSteps';
import Panel from '../../components/Panel';
import Toggle from '../../components/Toggle';
import { createGroup } from '../../groups.api';
import { saveWelcomeScreen } from '../../settings.api';
import {
    basicsErrors,
    clearDraft,
    getCover,
    loadDraft,
    MAX_RULE_LENGTH,
    MAX_RULES,
    newRuleId,
    rulesError,
    saveDraft,
    SUGGESTED_RULES,
} from './groupDraft';

export default function CreateGroupRules() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const verifiedHost = user?.host_status === 'verified';
    const [draft, setDraft] = useState(loadDraft);
    const [tried, setTried] = useState(false);
    const [removing, setRemoving] = useState(null);
    const [creating, setCreating] = useState(false);
    const [failure, setFailure] = useState('');
    // Set once the group exists but its rules didn't save, so a retry doesn't create it twice.
    const [createdId, setCreatedId] = useState(null);

    // Step 1 isn't done (opened this page directly): go back to it.
    if (!createdId && Object.keys(basicsErrors(draft, verifiedHost)).length > 0) {
        return <Navigate to="/groups/new" replace />;
    }

    const isPublic = draft.privacy === 'public';
    const problem = tried ? rulesError(draft) : null;
    const usedTexts = new Set(draft.rules.map((rule) => rule.text.trim()));
    const full = draft.rules.length >= MAX_RULES;

    function change(update) {
        setDraft((current) => {
            const next = { ...current, ...(typeof update === 'function' ? update(current) : update) };
            saveDraft(next);
            return next;
        });
    }

    function addRule(text = '') {
        if (full) return;
        change((current) => ({ rules: [...current.rules, { id: newRuleId(), text }] }));
    }

    function editRule(id, text) {
        change((current) => ({ rules: current.rules.map((rule) => (rule.id === id ? { ...rule, text } : rule)) }));
    }

    function removeRule(id) {
        change((current) => ({ rules: current.rules.filter((rule) => rule.id !== id) }));
    }

    /** An empty rule goes right away; one with text asks first. */
    function askRemove(rule) {
        if (rule.text.trim()) setRemoving(rule);
        else removeRule(rule.id);
    }

    function finish(id) {
        clearDraft();
        navigate(isPublic ? `/groups/${id}/launch` : `/groups/${id}`);
    }

    async function saveRules(id) {
        await saveWelcomeScreen(id, {
            enabled: true,
            title: `Welcome to ${draft.name.trim()}`.slice(0, 60),
            message: '',
            rules: draft.rules.map((rule) => ({ id: rule.id, text: rule.text.trim() })),
            mustAgree: draft.mustAgree,
            reagreeOnChange: false,
        });
    }

    async function create() {
        setTried(true);
        if (rulesError(draft)) return;
        setCreating(true);
        setFailure('');

        let id = createdId;
        if (!id) {
            try {
                ({ id } = await createGroup(draft, getCover()));
                setCreatedId(id);
            } catch (error) {
                const fieldErrors = getFieldErrors(error);
                setFailure(
                    error.response?.status === 403
                        ? 'Only verified Hosts can create private groups. Go back and pick Public.'
                        : Object.keys(fieldErrors).length
                          ? `${Object.values(fieldErrors)[0]} Go back to Basics to fix it.`
                          : 'Couldn’t create the group. Try again.',
                );
                setCreating(false);
                return;
            }
        }

        try {
            await saveRules(id);
            finish(id);
        } catch {
            setFailure('Your group was created, but its rules didn’t save. Try again, or add them later in Settings.');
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
                <CreateGroupSteps current={1} privacy={draft.privacy} />
            </div>

            <div className="mt-5 grid items-start gap-4 lg:grid-cols-[1fr_400px]">
                <Panel
                    title="Group rules"
                    subtitle="New members see these on the group’s welcome screen. You can change them later in Settings."
                >
                    {draft.rules.length > 0 ? (
                        <ol className="mt-4 space-y-2">
                            {draft.rules.map((rule, index) => (
                                <li key={rule.id} className="flex items-start gap-2">
                                    <span className="mt-2.5 w-5 shrink-0 text-right text-xs font-semibold text-muted tabular-nums">
                                        {index + 1}.
                                    </span>
                                    <div className="flex-1">
                                        <input
                                            value={rule.text}
                                            onChange={(event) => editRule(rule.id, event.target.value)}
                                            maxLength={MAX_RULE_LENGTH}
                                            aria-label={`Rule ${index + 1}`}
                                            aria-invalid={(tried && !rule.text.trim()) || undefined}
                                            placeholder="Write a rule"
                                            autoFocus={!rule.text}
                                            className="h-10 w-full rounded-xl border border-field bg-white px-3 text-sm text-ink outline-none focus:border-brand aria-invalid:border-danger-line"
                                        />
                                        {rule.text.length > MAX_RULE_LENGTH - 20 && (
                                            <p className="mt-1 text-right text-[11px] text-muted tabular-nums">
                                                {rule.text.length}/{MAX_RULE_LENGTH}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => askRemove(rule)}
                                        aria-label={`Remove rule ${index + 1}`}
                                        className="mt-1 grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
                                    >
                                        <X aria-hidden="true" className="size-4" />
                                    </button>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
                            No rules yet. Write your own, or start from a suggestion below.
                        </p>
                    )}

                    <Button variant="secondary" size="sm" className="mt-3" onClick={() => addRule()} disabled={full}>
                        <Plus aria-hidden="true" className="size-4" />
                        Add rule
                    </Button>
                    {full && <p className="mt-2 text-xs text-muted">You can have up to {MAX_RULES} rules.</p>}

                    {problem && <FieldError className="mt-3">{problem}</FieldError>}

                    <div className="mt-6 border-t border-divider pt-4">
                        <p className="text-xs font-semibold text-ink">Suggestions</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {SUGGESTED_RULES.filter((text) => !usedTexts.has(text)).map((text) => (
                                <button
                                    key={text}
                                    type="button"
                                    onClick={() => addRule(text)}
                                    disabled={full}
                                    className="inline-flex items-center gap-1 rounded-full border border-divider bg-white px-3 py-1.5 text-left text-xs text-ink hover:border-brand disabled:opacity-50"
                                >
                                    <Plus aria-hidden="true" className="size-3 shrink-0 text-brand" />
                                    {text}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-6 flex items-start justify-between gap-4 border-t border-divider pt-4">
                        <div>
                            <p className="text-sm font-semibold text-ink">Members agree before entering</p>
                            <p className="mt-0.5 text-xs text-muted">
                                New members tick “I agree” on the welcome screen before they see the group.
                            </p>
                        </div>
                        <Toggle
                            checked={draft.mustAgree}
                            onChange={(mustAgree) => change({ mustAgree })}
                            label="Members agree before entering"
                        />
                    </div>
                </Panel>

                <div className="space-y-4">
                    <Panel title="Your group">
                        <dl className="mt-3 divide-y divide-divider text-sm">
                            {[
                                ['Name', draft.name],
                                ['Category', draft.category],
                                ['Type', isPublic ? 'Public · Community' : 'Private'],
                                ...(isPublic ? [] : [['Institution or company', draft.organization]]),
                                ['Primary Host', user?.display_name || user?.name || 'You'],
                                ['Rules', draft.rules.filter((rule) => rule.text.trim()).length],
                            ].map(([label, value]) => (
                                <div key={label} className="flex justify-between gap-4 py-2.5">
                                    <dt className="text-muted">{label}</dt>
                                    <dd className="text-right font-semibold text-ink">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="mt-3 text-xs text-muted">
                            {isPublic
                                ? 'Next: invite your first members. Your group is listed in Explore once enough of them join.'
                                : 'After you create it, share its invite link and set up Units from the dashboard.'}
                        </p>
                    </Panel>

                    {failure && <Alert variant="error">{failure}</Alert>}

                    <div className="flex flex-wrap gap-2">
                        {createdId ? (
                            <Button variant="neutral" size="sm" onClick={() => finish(createdId)} disabled={creating}>
                                Skip for now
                            </Button>
                        ) : (
                            <Button to="/groups/new" variant="neutral" size="sm">
                                Back
                            </Button>
                        )}
                        <Button
                            variant="accent"
                            size="sm"
                            loading={creating}
                            loadingText={createdId ? 'Saving rules…' : 'Creating…'}
                            onClick={create}
                        >
                            {createdId ? 'Save rules' : 'Create group'}
                        </Button>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={Boolean(removing)}
                title="Remove this rule?"
                confirmLabel="Remove"
                onConfirm={() => {
                    removeRule(removing.id);
                    setRemoving(null);
                }}
                onCancel={() => setRemoving(null)}
            >
                “{removing?.text}” will be taken off the list.
            </ConfirmDialog>
        </section>
    );
}
