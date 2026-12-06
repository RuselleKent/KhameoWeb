// Settings / Welcome screen (/groups/:groupId/settings/welcome) for the Primary Host of a public group, and,
// with `nav`, of a private group (PrivateWelcomeScreen). Loads and saves with getWelcomeScreen() and
// saveWelcomeScreen() in settings.api.js (docs/api-group-settings.md section 2).
// WelcomeCard is also what members see before they enter the group (GroupLayout).

import { useCallback, useState } from 'react';
import { GripVertical, Plus, X } from 'lucide-react';
import { useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import { formatLongDate } from '../../../home/dates';
import LoadState from '../../../settings/components/LoadState';
import useLoad from '../../../settings/useLoad';
import GroupCover from '../../components/GroupCover';
import GroupLogo from '../../components/GroupLogo';
import Modal from '../../components/Modal';
import Panel from '../../components/Panel';
import SettingsNav from '../../components/SettingsNav';
import Toggle from '../../components/Toggle';
import { getWelcomeScreen, saveWelcomeScreen } from '../../settings.api';
import { PUBLIC_HOST_SETTINGS } from './settingsSections';

// Most characters allowed, and the most rules.
const LIMITS = { title: 60, message: 600, rule: 120, rules: 10 };

const fieldClass =
    'w-full rounded-xl border border-divider bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand';

/** Loads the saved welcome screen, then shows the editor. `nav` is the settings menu (default: the public one). */
export default function PublicHostWelcomeScreen({ nav }) {
    const { groupId } = useParams();
    const load = useCallback(() => getWelcomeScreen(groupId), [groupId]);
    const { data, loading, error, reload } = useLoad(load);
    const menu = nav ?? <SettingsNav sections={PUBLIC_HOST_SETTINGS} />;

    if (!data) {
        return (
            <div className="grid grid-cols-[260px_1fr] items-start gap-4">
                {menu}
                <LoadState loading={loading} error={error} onRetry={reload} />
            </div>
        );
    }

    return (
        <WelcomeScreenEditor
            nav={menu}
            initial={withoutDate(data)}
            savedLabel={data.updated_at ? `Last saved ${formatLongDate(data.updated_at)}` : 'Not saved yet'}
            onSave={(welcome) => saveWelcomeScreen(groupId, welcome)}
        />
    );
}

/** The editor compares fields to spot changes, so the date is left out. */
function withoutDate(welcome) {
    // eslint-disable-next-line no-unused-vars
    const { updated_at, ...fields } = welcome;
    return fields;
}

/**
 * The screen new members see once before entering: title, message, group rules and an "I agree" step.
 * - `initial`    the saved welcome screen to start from
 * - `savedLabel` "Last saved …" text
 * - `onSave(welcome)` saves it; resolves when saved
 */
function WelcomeScreenEditor({ nav, initial, savedLabel, onSave }) {
    const { group } = useOutletContext();
    const [saved, setSaved] = useState(initial);
    const [form, setForm] = useState(initial);
    const [lastSaved, setLastSaved] = useState(savedLabel);
    const [saving, setSaving] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [dragIndex, setDragIndex] = useState(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    const changed = JSON.stringify(form) !== JSON.stringify(saved);
    const titleMissing = form.enabled && !form.title.trim();

    function update(field, value) {
        setForm((values) => ({ ...values, [field]: value }));
    }

    function updateRules(change) {
        setForm((values) => ({ ...values, rules: change(values.rules) }));
    }

    function addRule() {
        updateRules((rules) => [...rules, { id: crypto.randomUUID(), text: '' }]);
    }

    /** Moves the rule at `from` to `to` (drag and drop, or the arrow keys on its handle). */
    function moveRule(from, to) {
        if (to < 0 || to >= form.rules.length || from === to) return;
        updateRules((rules) => {
            const next = [...rules];
            const [rule] = next.splice(from, 1);
            next.splice(to, 0, rule);
            return next;
        });
    }

    // Empty rules are dropped.
    async function save() {
        const cleaned = { ...form, rules: form.rules.filter((rule) => rule.text.trim()) };
        setSaveFailed(false);
        setSaving(true);
        try {
            await onSave(cleaned);
        } catch {
            setSaveFailed(true);
            setSaving(false);
            return;
        }
        setSaving(false);
        setForm(cleaned);
        setSaved(cleaned);
        setLastSaved('Saved just now');
    }

    return (
        <div className="grid grid-cols-[260px_1fr_340px] items-start gap-4">
            {nav}

            <Panel
                title="Welcome screen"
                subtitle="New members see this once when they join, before they can enter the group. Members who already joined see it again only if you change the rules."
            >
                <SwitchRow
                    label="Show a welcome screen to new members"
                    hint="Appears the first time someone opens the group."
                    checked={form.enabled}
                    onChange={(value) => update('enabled', value)}
                />

                <Field label="Welcome title" length={form.title.length} limit={LIMITS.title}>
                    <input
                        value={form.title}
                        maxLength={LIMITS.title}
                        onChange={(event) => update('title', event.target.value)}
                        aria-invalid={titleMissing}
                        className={cn(fieldClass, 'aria-invalid:border-danger')}
                    />
                </Field>
                {titleMissing && (
                    <p className="mt-1 text-xs text-danger">Add a title, or turn the welcome screen off.</p>
                )}

                <Field label="Welcome message" length={form.message.length} limit={LIMITS.message}>
                    <textarea
                        value={form.message}
                        maxLength={LIMITS.message}
                        rows={4}
                        onChange={(event) => update('message', event.target.value)}
                        className={cn(fieldClass, 'resize-none')}
                    />
                </Field>

                <div className="mt-5 flex justify-between text-xs">
                    <span className="font-semibold text-ink">Group rules</span>
                    <span className="text-muted">
                        {form.rules.length} of {LIMITS.rules} rules · {LIMITS.rule} characters each
                    </span>
                </div>

                <ol className="mt-2 space-y-2">
                    {form.rules.map((rule, index) => (
                        <li
                            key={rule.id}
                            onDragOver={(event) => {
                                event.preventDefault();
                                if (dragIndex !== null && dragIndex !== index) {
                                    moveRule(dragIndex, index);
                                    setDragIndex(index);
                                }
                            }}
                            className={cn(
                                'flex items-center gap-2 rounded-xl border border-divider bg-white px-2 py-1',
                                dragIndex === index && 'border-brand bg-brand-soft',
                            )}
                        >
                            {/* Drag the handle (or use the arrow keys on it) to reorder. Only the handle drags,
                                so selecting text in the rule still works. */}
                            <button
                                type="button"
                                draggable
                                onDragStart={() => setDragIndex(index)}
                                onDragEnd={() => setDragIndex(null)}
                                aria-label={`Move rule ${index + 1} (arrow keys)`}
                                onKeyDown={(event) => {
                                    if (event.key === 'ArrowUp') moveRule(index, index - 1);
                                    if (event.key === 'ArrowDown') moveRule(index, index + 1);
                                }}
                                className="cursor-grab rounded p-0.5 text-muted hover:text-ink"
                            >
                                <GripVertical aria-hidden="true" className="size-4" />
                            </button>
                            <span className="w-5 text-xs font-semibold text-brand">{index + 1}.</span>
                            <input
                                value={rule.text}
                                maxLength={LIMITS.rule}
                                placeholder="Write a rule"
                                aria-label={`Rule ${index + 1}`}
                                onChange={(event) =>
                                    updateRules((rules) =>
                                        rules.map((item) =>
                                            item.id === rule.id ? { ...item, text: event.target.value } : item,
                                        ),
                                    )
                                }
                                className="h-8 min-w-0 flex-1 bg-transparent text-xs text-ink outline-none"
                            />
                            <span className="text-[11px] text-muted tabular-nums">
                                {rule.text.length}/{LIMITS.rule}
                            </span>
                            <button
                                type="button"
                                aria-label={`Remove rule ${index + 1}`}
                                onClick={() => updateRules((rules) => rules.filter((item) => item.id !== rule.id))}
                                className="rounded p-1 text-muted hover:bg-canvas hover:text-ink"
                            >
                                <X aria-hidden="true" className="size-3.5" />
                            </button>
                        </li>
                    ))}
                </ol>

                <button
                    type="button"
                    onClick={addRule}
                    disabled={form.rules.length >= LIMITS.rules}
                    className="mt-3 flex h-10 w-full items-center justify-center gap-1 rounded-xl border border-dashed border-brand/50 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-40"
                >
                    <Plus aria-hidden="true" className="size-3.5" />
                    {form.rules.length >= LIMITS.rules ? `Up to ${LIMITS.rules} rules` : 'Add rule'}
                </button>

                <SwitchRow
                    label="New members must agree to the rules"
                    hint="They tick “I agree” before they can enter."
                    checked={form.mustAgree}
                    onChange={(value) => update('mustAgree', value)}
                />
                <SwitchRow
                    label="Ask everyone to agree again when rules change"
                    hint="Shows the updated rules to existing members on their next visit."
                    checked={form.reagreeOnChange}
                    onChange={(value) => update('reagreeOnChange', value)}
                />

                <div className="mt-6 flex flex-wrap items-center gap-2">
                    <Button
                        size="sm"
                        disabled={!changed || titleMissing}
                        loading={saving}
                        loadingText="Saving…"
                        onClick={save}
                    >
                        Save welcome screen
                    </Button>
                    <Button variant="neutral" size="sm" onClick={() => setPreviewOpen(true)}>
                        Preview as new member
                    </Button>
                    <span className={cn('ml-auto text-xs', saveFailed ? 'text-danger' : 'text-muted')}>
                        {saveFailed ? 'Couldn’t save. Try again.' : changed ? 'Unsaved changes' : lastSaved}
                    </span>
                </div>
            </Panel>

            <div>
                <p className="mb-2 text-xs font-semibold text-muted">Preview · what new members see</p>
                {form.enabled ? (
                    <WelcomeCard welcome={form} group={group} />
                ) : (
                    <Panel>
                        <p className="text-sm font-semibold text-ink">Welcome screen is off</p>
                        <p className="mt-1 text-xs text-muted">New members go straight into the group.</p>
                    </Panel>
                )}
            </div>

            <Modal
                open={previewOpen}
                onClose={() => setPreviewOpen(false)}
                label="Preview as new member"
                className="max-w-[440px]"
            >
                <p className="mb-3 pr-8 text-xs font-semibold text-muted">Preview · nothing here is saved</p>
                <WelcomeCard welcome={form} group={group} interactive onEnter={() => setPreviewOpen(false)} />
            </Modal>
        </div>
    );
}

/**
 * The welcome card itself. `interactive` lets you tick "I agree" and press the button (in the preview pop-up);
 * otherwise it's a still picture that updates as you type.
 */
export function WelcomeCard({ welcome, group, interactive = false, entering = false, onEnter }) {
    const [agreed, setAgreed] = useState(false);
    const rules = welcome.rules.filter((rule) => rule.text.trim());
    const canEnter = !welcome.mustAgree || agreed;

    return (
        <article className="overflow-hidden rounded-card border border-divider bg-white">
            <GroupCover src={group.coverUrl} tone={group.kind === 'community' ? 'navy' : 'teal'} className="h-24" />
            <div className="p-4">
                <GroupLogo src={group.logoUrl} className="size-10 rounded-xl" />
                <h3 className="mt-3 text-base leading-tight text-ink">{welcome.title || `Welcome to ${group.name}`}</h3>
                <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-muted">{welcome.message}</p>

                {rules.length > 0 && (
                    <>
                        <p className="mt-3 text-xs font-semibold text-ink">Group rules</p>
                        <ol className="mt-1.5 space-y-1.5 text-xs text-ink">
                            {rules.map((rule, index) => (
                                <li key={rule.id}>
                                    {index + 1}. {rule.text}
                                </li>
                            ))}
                        </ol>
                    </>
                )}

                {welcome.mustAgree && (
                    <label className="mt-3 flex items-center gap-2 text-xs text-ink">
                        <input
                            type="checkbox"
                            checked={agreed}
                            disabled={!interactive}
                            onChange={(event) => setAgreed(event.target.checked)}
                            className="accent-brand"
                        />
                        I’ve read and agree to the group rules
                    </label>
                )}

                <Button
                    size="sm"
                    className="mt-3 w-full"
                    disabled={interactive && !canEnter}
                    loading={entering}
                    loadingText="Entering…"
                    onClick={interactive ? onEnter : undefined}
                >
                    {welcome.mustAgree ? 'Agree and enter group' : 'Enter group'}
                </Button>
            </div>
        </article>
    );
}

/** A setting with a short explanation and an on/off switch. */
function SwitchRow({ label, hint, checked, onChange }) {
    return (
        <div className="mt-4 flex items-center gap-4 border-t border-divider pt-4">
            <div className="flex-1">
                <p className="text-sm font-semibold text-ink">{label}</p>
                <p className="text-xs text-muted">{hint}</p>
            </div>
            <Toggle label={label} checked={checked} onChange={onChange} />
        </div>
    );
}

/** Label, character counter and the field. */
function Field({ label, length, limit, children }) {
    return (
        <label className="mt-4 block">
            <span className="flex justify-between text-sm font-semibold text-ink">
                {label}
                <span className="text-xs font-normal text-muted tabular-nums">
                    {length} / {limit}
                </span>
            </span>
            <span className="mt-2 block">{children}</span>
        </label>
    );
}
