// FRONTEND ONLY: no backend yet. Setup step 1 in Solo Practice (/practice/new/setup) and Real Time Rehearsal
// (/rehearsal/new/setup): title, estimated time duration, your role and who you're presenting to. Roles and audiences start from Settings → Roles
// (getPracticeRoles); roles or audiences added here only belong to this session.

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Panel from '../../../groups/components/Panel';
import Pill from '../../../groups/components/Pill';
import { getPracticeRoles } from '../../../settings/settings.api';
import { AddChip, Chip } from '../components/Chips';
import { DURATION_PRESETS, MAX_DURATION, selectedRole } from '../setupDraft';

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

                <DurationPicker draft={draft} change={change} />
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

/** Up to 15, 30 or 60 minutes, or a custom number of minutes up to 90. */
function DurationPicker({ draft, change }) {
    const custom = draft.customDuration;

    return (
        <fieldset className="mt-5">
            <legend className="text-sm font-semibold text-ink">Estimated time duration</legend>
            <p className="text-xs text-muted">
                About how long you plan to speak. It helps plan your sections; you won’t be cut off.
            </p>
            <div
                role="radiogroup"
                aria-label="Estimated time duration"
                className="mt-2 flex flex-wrap items-center gap-2"
            >
                {DURATION_PRESETS.map((preset) => (
                    <Chip
                        key={preset.minutes}
                        role="radio"
                        selected={!custom && draft.duration === preset.minutes}
                        onClick={() => change({ duration: preset.minutes, customDuration: false })}
                    >
                        {preset.label}
                    </Chip>
                ))}
                <Chip role="radio" selected={custom} onClick={() => change({ customDuration: true })}>
                    Custom
                </Chip>
                {custom && (
                    <label className="flex items-center gap-2 text-xs text-muted">
                        <input
                            type="number"
                            min={1}
                            max={MAX_DURATION}
                            step={1}
                            value={Number.isInteger(draft.duration) ? draft.duration : ''}
                            onChange={(event) => {
                                const minutes = Number.parseInt(event.target.value, 10);
                                change({ duration: Number.isNaN(minutes) ? null : minutes });
                            }}
                            aria-label="Custom duration in minutes"
                            className="h-9 w-20 rounded-xl border border-field bg-white px-3 text-sm text-ink outline-none focus:border-brand"
                        />
                        minutes (up to {MAX_DURATION})
                    </label>
                )}
            </div>
        </fieldset>
    );
}