// FRONTEND ONLY: no backend yet. Setup step 1 (/rehearsal/new/setup): title, time limit, your role and
// who you're presenting to. Roles and audiences start from Settings → Roles (getPracticeRoles);
// roles or audiences added here only belong to this session.

import { useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';
import Pill from '../../../groups/components/Pill';
import { getPracticeRoles } from '../../../settings/settings.api';
import { selectedRole, TIME_LIMITS } from '../setupDraft';

/** A temporary id for a role or audience added here. BACKEND: real ids come back when the session is saved. */
function newId(prefix) {
    return `${prefix}-new-${Date.now()}`;
}

export default function BasicsStep() {
    const { draft, change } = useOutletContext();
    const [loadFailed, setLoadFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const needsRoles = draft.roles === null;

    // First visit: copy your roles and audiences from Settings into the draft.
    useEffect(() => {
        if (!needsRoles) return undefined;
        let active = true;
        getPracticeRoles()
            .then(({ roles }) => active && change({ roles, roleId: roles[0]?.id ?? null }))
            .catch(() => active && setLoadFailed(true));
        return () => {
            active = false;
        };
        // `change` is rebuilt every render; this only runs while the roles are missing.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [needsRoles, attempt]);

    const role = selectedRole(draft);

    function updateRole(update) {
        change({ roles: draft.roles.map((item) => (item.id === role.id ? { ...item, ...update } : item)) });
    }

    function addRole(name) {
        const newRole = { id: newId('role'), name, audiences: [] };
        change({ roles: [...draft.roles, newRole], roleId: newRole.id });
    }

    function toggleAudience(audienceId) {
        updateRole({
            audiences: role.audiences.map((audience) =>
                audience.id === audienceId ? { ...audience, selected: !audience.selected } : audience,
            ),
        });
    }

    function addAudience(name) {
        updateRole({ audiences: [...role.audiences, { id: newId('aud'), name, selected: true }] });
    }

    return (
        <div className="space-y-4">
            <Panel>
                <label htmlFor="setup-title" className="text-sm font-semibold text-ink">
                    Presentation title
                </label>
                <input
                    id="setup-title"
                    value={draft.title}
                    onChange={(event) => change({ title: event.target.value })}
                    placeholder="e.g. Thesis defense run-through"
                    maxLength={120}
                    className="mt-2 h-11 w-full rounded-xl border border-field bg-white px-4 text-sm text-ink outline-none focus:border-brand"
                />

                <p className="mt-5 text-sm font-semibold text-ink">Time limit</p>
                <div role="radiogroup" aria-label="Time limit" className="mt-2 flex flex-wrap gap-2">
                    {TIME_LIMITS.map((minutes) => (
                        <Chip
                            key={minutes}
                            role="radio"
                            selected={draft.timeLimit === minutes}
                            onClick={() => change({ timeLimit: minutes })}
                        >
                            {minutes} min
                        </Chip>
                    ))}
                </div>
            </Panel>

            <Panel>
                <p className="text-sm font-semibold text-ink">Your roles</p>
                {loadFailed && needsRoles ? (
                    <p className="mt-2 text-sm text-danger">
                        Couldn’t load your roles.{' '}
                        <button
                            type="button"
                            className="font-semibold underline"
                            onClick={() => {
                                setLoadFailed(false);
                                setAttempt((count) => count + 1);
                            }}
                        >
                            Try again
                        </button>
                    </p>
                ) : needsRoles ? (
                    <p className="mt-2 text-sm text-muted">Loading your roles…</p>
                ) : (
                    <>
                        <div role="radiogroup" aria-label="Your role" className="mt-2 flex flex-wrap gap-2">
                            {draft.roles.map((item) => (
                                <Chip
                                    key={item.id}
                                    role="radio"
                                    square
                                    selected={item.id === draft.roleId}
                                    onClick={() => change({ roleId: item.id })}
                                >
                                    {item.name}
                                </Chip>
                            ))}
                            <AddChip label="Add role" square onAdd={addRole} />
                        </div>

                        {role && (
                            <>
                                <div className="mt-5 flex items-center justify-between">
                                    <p className="text-sm font-semibold text-ink">Target audiences for {role.name}</p>
                                    <Pill tone="success">
                                        {role.audiences.filter((audience) => audience.selected).length} of{' '}
                                        {role.audiences.length} selected
                                    </Pill>
                                </div>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {role.audiences.map((audience) => (
                                        <Chip
                                            key={audience.id}
                                            selected={audience.selected}
                                            onClick={() => toggleAudience(audience.id)}
                                        >
                                            {audience.selected && <Check aria-hidden="true" className="size-3.5" />}
                                            {audience.name}
                                        </Chip>
                                    ))}
                                    <AddChip label="Add audience" onAdd={addAudience} />
                                </div>
                            </>
                        )}
                    </>
                )}
            </Panel>
        </div>
    );
}

/** A pill you can pick. `role="radio"` for pick-one rows; otherwise it toggles (aria-pressed). */
function Chip({ selected, onClick, role, square = false, children }) {
    const state = role === 'radio' ? { role, 'aria-checked': selected } : { 'aria-pressed': selected };
    return (
        <button
            type="button"
            {...state}
            onClick={onClick}
            className={cn(
                'flex h-9 items-center gap-1.5 border px-4 text-xs font-semibold transition-colors',
                square ? 'rounded-xl' : 'rounded-full',
                selected
                    ? 'border-brand-dark bg-brand-dark text-white'
                    : 'border-line bg-white text-ink hover:bg-canvas',
            )}
        >
            {children}
        </button>
    );
}

/** "+ Add …" chip that turns into a small text box. Enter adds, Escape cancels. */
function AddChip({ label, square = false, onAdd }) {
    const [editing, setEditing] = useState(false);
    const [text, setText] = useState('');
    const shape = square ? 'rounded-xl' : 'rounded-full';

    function finish(save) {
        const value = text.trim();
        if (save && value) onAdd(value);
        setText('');
        setEditing(false);
    }

    if (editing) {
        return (
            <input
                autoFocus
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') finish(true);
                    if (event.key === 'Escape') finish(false);
                }}
                onBlur={() => finish(true)}
                aria-label={label}
                placeholder={label.replace('Add ', 'New ')}
                maxLength={40}
                className={cn('h-9 w-44 border border-brand bg-white px-3 text-xs text-ink outline-none', shape)}
            />
        );
    }

    return (
        <button
            type="button"
            onClick={() => setEditing(true)}
            className={cn(
                'flex h-9 items-center gap-1 border border-dashed border-line px-4 text-xs font-semibold text-brand hover:bg-canvas',
                shape,
            )}
        >
            <Plus aria-hidden="true" className="size-3.5" />
            {label}
        </button>
    );
}