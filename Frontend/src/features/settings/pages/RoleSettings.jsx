// Settings / Role and audiences (/settings/roles): the roles you practice for, and each role's audiences.
// Loads with getPracticeRoles() and saves the whole list with savePracticeRoles() (see settings.api.js).

import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import LoadState from '../components/LoadState';
import { getPracticeRoles, savePracticeRoles } from '../settings.api';
import useLoad from '../useLoad';

const MAX_AUDIENCES = 20;
const NAME_LIMIT = 40;

/** Loads the roles, then shows the editor. */
export default function RoleSettings() {
    const { data, setData, loading, error, reload } = useLoad(getPracticeRoles);

    return (
        <LoadState loading={loading} error={error} onRetry={reload}>
            {/* `key` restarts the editor from the saved roles after each save. */}
            {data && <RoleEditor key={JSON.stringify(data.roles)} saved={data.roles} onSaved={setData} />}
        </LoadState>
    );
}

/** Pick a role, tick its audiences, add new roles or audiences, then save. */
function RoleEditor({ saved, onSaved }) {
    const [roles, setRoles] = useState(() => withKeys(saved));
    const [activeKey, setActiveKey] = useState(() => withKeys(saved)[0]?.key);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');

    const active = roles.find((role) => role.key === activeKey);
    const changed = JSON.stringify(withoutKeys(roles)) !== JSON.stringify(saved);
    const selectedCount = active?.audiences.filter((audience) => audience.selected).length ?? 0;

    /** Applies `change` to the selected role's audiences. */
    function updateAudiences(change) {
        setRoles((current) =>
            current.map((role) => (role.key === activeKey ? { ...role, audiences: change(role.audiences) } : role)),
        );
    }

    function toggleAudience(audienceKey) {
        updateAudiences((audiences) =>
            audiences.map((audience) =>
                audience.key === audienceKey ? { ...audience, selected: !audience.selected } : audience,
            ),
        );
    }

    function addAudience(name) {
        updateAudiences((audiences) => [...audiences, { id: null, key: crypto.randomUUID(), name, selected: true }]);
    }

    function addRole(name) {
        const key = crypto.randomUUID();
        setRoles((current) => [...current, { id: null, key, name, audiences: [] }]);
        setActiveKey(key);
    }

    async function save() {
        setSaving(true);
        setSaveError('');
        try {
            onSaved(await savePracticeRoles(withoutKeys(roles)));
        } catch {
            setSaveError('Couldn’t save your roles. Try again.');
            setSaving(false);
        }
    }

    function reset() {
        const fresh = withKeys(saved);
        setRoles(fresh);
        setActiveKey(fresh[0]?.key);
    }

    return (
        <Panel
            title="Role and audiences"
            subtitle="Add the roles you practice for. Each role keeps its own target audiences, and they pre-fill every new practice session."
        >
            <p className="mt-4 text-xs font-semibold text-ink">Your roles</p>
            <div className="mt-2 flex flex-wrap gap-2">
                {roles.map((role) => (
                    <button
                        key={role.key}
                        type="button"
                        aria-pressed={role.key === activeKey}
                        onClick={() => setActiveKey(role.key)}
                        className={cn(
                            'h-10 rounded-xl border px-4 text-sm font-semibold transition-colors',
                            role.key === activeKey
                                ? 'border-brand bg-brand text-white'
                                : 'border-divider bg-white text-ink hover:border-line',
                        )}
                    >
                        {role.name}
                    </button>
                ))}
                <AddChip
                    label="Add role"
                    placeholder="Role name"
                    taken={roles.map((role) => role.name)}
                    onAdd={addRole}
                    className="h-10 rounded-xl"
                />
            </div>

            {active && (
                <>
                    <div className="mt-5 flex items-center justify-between">
                        <p className="text-xs font-semibold text-ink">Target audiences for {active.name}</p>
                        <Pill tone="info">
                            {selectedCount} of {active.audiences.length} selected
                        </Pill>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {active.audiences.map((audience) => (
                            <button
                                key={audience.key}
                                type="button"
                                aria-pressed={audience.selected}
                                onClick={() => toggleAudience(audience.key)}
                                className={cn(
                                    'flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors',
                                    audience.selected
                                        ? 'border-brand bg-brand text-white'
                                        : 'border-divider bg-white text-ink hover:border-line',
                                )}
                            >
                                {audience.selected && <Check aria-hidden="true" className="size-3.5" />}
                                {audience.name}
                            </button>
                        ))}
                        {active.audiences.length < MAX_AUDIENCES && (
                            <AddChip
                                label="Add audience"
                                placeholder="Audience"
                                taken={active.audiences.map((audience) => audience.name)}
                                onAdd={addAudience}
                                className="h-9 rounded-full text-xs"
                            />
                        )}
                    </div>
                    <p className="mt-3 text-xs text-muted">
                        Add up to {MAX_AUDIENCES} audiences per role. Switching roles shows that role’s own audiences.
                        Past sessions are not affected.
                    </p>
                </>
            )}

            {saveError && <p className="mt-3 text-xs text-danger">{saveError}</p>}
            <div className="mt-5 flex gap-2">
                <Button size="sm" loading={saving} loadingText="Saving…" disabled={!changed} onClick={save}>
                    Save roles
                </Button>
                <Button variant="secondary" size="sm" disabled={!changed || saving} onClick={reset}>
                    Reset
                </Button>
            </div>
        </Panel>
    );
}

/**
 * A dashed "+ Add …" button that turns into a small text field.
 * Enter or "Add" adds the name; Esc or an empty field closes it. Names already in `taken` are refused.
 */
function AddChip({ label, placeholder, taken, onAdd, className }) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const trimmed = name.trim();
    const duplicate = taken.some((item) => item.toLowerCase() === trimmed.toLowerCase());

    function close() {
        setOpen(false);
        setName('');
    }

    function submit() {
        if (!trimmed || duplicate) return;
        onAdd(trimmed);
        close();
    }

    if (!open) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                className={cn(
                    'flex items-center gap-1 border border-dashed border-line px-3.5 text-sm font-semibold text-brand hover:bg-brand-soft',
                    className,
                )}
            >
                <Plus aria-hidden="true" className="size-3.5" />
                {label}
            </button>
        );
    }

    return (
        <span className={cn('flex items-center gap-1 border border-brand bg-white pr-1 pl-3', className)}>
            <input
                autoFocus
                value={name}
                maxLength={NAME_LIMIT}
                placeholder={placeholder}
                aria-label={label}
                aria-invalid={duplicate}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        submit();
                    }
                    if (event.key === 'Escape') close();
                }}
                onBlur={() => !trimmed && close()}
                className="w-36 bg-transparent text-sm text-ink outline-none aria-invalid:text-danger"
            />
            <button
                type="button"
                onClick={submit}
                disabled={!trimmed || duplicate}
                className="rounded-full px-2 py-1 text-xs font-semibold text-brand disabled:opacity-40"
            >
                Add
            </button>
        </span>
    );
}

/** Gives every role and audience a `key` for React (new ones have no id yet). */
function withKeys(roles) {
    return roles.map((role) => ({
        ...role,
        key: role.id,
        audiences: role.audiences.map((audience) => ({ ...audience, key: audience.id })),
    }));
}

/** The roles as the API expects them (no `key`): { id, name, audiences: [{ id, name, selected }] }. */
function withoutKeys(roles) {
    return roles.map((role) => ({
        id: role.id,
        name: role.name,
        audiences: role.audiences.map((audience) => ({
            id: audience.id,
            name: audience.name,
            selected: audience.selected,
        })),
    }));
}