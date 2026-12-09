// Settings / Group profile (/groups/:groupId/settings) for the Primary Host of a public group, and, with `nav`,
// of a private group (GroupSettings). Cover, logo, name, tagline, description and category, with a live preview.
// Loads and saves with getProfile() and saveProfile() in settings.api.js (docs/api-group-settings.md section 1).

import { useCallback, useRef, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { getFieldErrors } from '../../../../lib/apiErrors';
import { cn } from '../../../../lib/utils';
import { formatLongDate } from '../../../home/dates';
import LoadState from '../../../settings/components/LoadState';
import useLoad from '../../../settings/useLoad';
import GroupCover from '../../components/GroupCover';
import GroupLogo from '../../components/GroupLogo';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import SettingsNav from '../../components/SettingsNav';
import { getProfile, saveProfile } from '../../settings.api';
import { PUBLIC_HOST_SETTINGS } from './settingsSections';

// Most characters allowed in each field.
const LIMITS = { name: 40, tagline: 120, description: 1000 };

// What each upload accepts.
const UPLOADS = {
    cover: { maxMb: 5, hint: '1600 × 400 px recommended · JPG or PNG · up to 5 MB' },
    logo: { maxMb: 2, hint: 'Square, at least 512 × 512 px · PNG or JPG · up to 2 MB' },
};
const IMAGE_TYPES = ['image/jpeg', 'image/png'];

const fieldClass =
    'w-full rounded-xl border border-divider bg-white px-4 py-3 text-sm text-ink outline-none focus:border-brand';

/** Loads the saved profile, then shows the form. `nav` is the settings menu (default: the public one). */
export default function PublicHostSettings({ nav }) {
    const { groupId } = useParams();
    const load = useCallback(() => getProfile(groupId), [groupId]);
    const { data, setData, loading, error, reload } = useLoad(load);
    const menu = nav ?? <SettingsNav sections={PUBLIC_HOST_SETTINGS} />;

    if (!data) {
        return (
            <div className="grid grid-cols-[220px_1fr] items-start gap-4">
                {menu}
                <LoadState loading={loading} error={error} onRetry={reload} />
            </div>
        );
    }

    // `key`: a fresh form after each save, starting from what the server kept.
    return <ProfileForm key={data.updated_at ?? 'new'} nav={menu} profile={data} onSaved={setData} />;
}

/** The form for one saved profile. Picked images upload with "Save changes". */
function ProfileForm({ nav, profile, onSaved }) {
    const { group, reloadGroup } = useOutletContext();
    const initial = toForm(profile);
    const [form, setForm] = useState(initial);
    const [uploadError, setUploadError] = useState({ cover: '', logo: '' });
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});
    const [saveFailed, setSaveFailed] = useState(false);

    const changed = asText(form) !== asText(initial);
    const canSave = changed && form.name.trim().length > 0 && !saving;
    const lastSaved = profile.updated_at
        ? `Last saved ${formatLongDate(profile.updated_at)}${profile.updated_by ? ` by ${profile.updated_by}` : ''}`
        : 'Not saved yet';

    function update(field, value) {
        setForm((values) => ({ ...values, [field]: value }));
    }

    /** Checks the picked image and shows it right away. The file itself uploads with "Save changes". */
    function pickImage(kind, file) {
        if (!file) return;
        const { maxMb } = UPLOADS[kind];
        if (!IMAGE_TYPES.includes(file.type)) {
            setUploadError((current) => ({ ...current, [kind]: 'Use a JPG or PNG image.' }));
            return;
        }
        if (file.size > maxMb * 1024 * 1024) {
            setUploadError((current) => ({ ...current, [kind]: `That image is over ${maxMb} MB.` }));
            return;
        }
        setUploadError((current) => ({ ...current, [kind]: '' }));
        setForm((values) => ({ ...values, [`${kind}Url`]: URL.createObjectURL(file), [`${kind}File`]: file }));
    }

    function removeImage(kind) {
        setUploadError((current) => ({ ...current, [kind]: '' }));
        setForm((values) => ({ ...values, [`${kind}Url`]: null, [`${kind}File`]: null }));
    }

    async function save() {
        setSaving(true);
        setErrors({});
        setSaveFailed(false);
        try {
            const saved = await saveProfile(group.id, form, {
                cover: form.coverFile,
                logo: form.logoFile,
                removeCover: !form.coverUrl && Boolean(profile.cover_url),
                removeLogo: !form.logoUrl && Boolean(profile.logo_url),
            });
            onSaved(saved);
            reloadGroup();
        } catch (saveError) {
            const fieldErrors = getFieldErrors(saveError);
            setErrors(fieldErrors);
            setSaveFailed(Object.keys(fieldErrors).length === 0);
            setSaving(false);
        }
    }

    return (
        <div className="grid grid-cols-[220px_1fr_340px] items-start gap-4">
            {nav}

            <Panel
                title="Group profile"
                subtitle="How your group looks to everyone in Groups and on invites. Only the Primary Host can change it."
            >
                <p className="mt-5 text-sm font-semibold text-ink">Cover image</p>
                <Cover url={form.coverUrl} kind={profile.kind} className="mt-2 h-44 rounded-xl" />
                <div className="mt-3 flex items-center gap-2">
                    <UploadButton label="Upload cover" onPick={(file) => pickImage('cover', file)} />
                    <RemoveButton disabled={!form.coverUrl} onClick={() => removeImage('cover')} />
                    <span className="ml-auto text-xs text-muted">{UPLOADS.cover.hint}</span>
                </div>
                {(uploadError.cover || errors.cover) && (
                    <p className="mt-1 text-xs text-danger">{uploadError.cover || errors.cover}</p>
                )}

                <div className="mt-5 flex items-center gap-4">
                    <GroupLogo src={form.logoUrl} className="size-20 rounded-2xl" />
                    <div>
                        <p className="text-sm font-semibold text-ink">Group logo</p>
                        <div className="mt-2 flex gap-2">
                            <UploadButton label="Upload logo" onPick={(file) => pickImage('logo', file)} />
                            <RemoveButton disabled={!form.logoUrl} onClick={() => removeImage('logo')} />
                        </div>
                        <p className="mt-2 text-xs text-muted">{UPLOADS.logo.hint}</p>
                        {(uploadError.logo || errors.logo) && (
                            <p className="mt-1 text-xs text-danger">{uploadError.logo || errors.logo}</p>
                        )}
                    </div>
                </div>

                <Field label="Group name" length={form.name.length} limit={LIMITS.name}>
                    <input
                        value={form.name}
                        maxLength={LIMITS.name}
                        onChange={(event) => update('name', event.target.value)}
                        aria-invalid={!form.name.trim()}
                        className={cn(fieldClass, 'aria-invalid:border-danger')}
                    />
                </Field>
                {(!form.name.trim() || errors.name) && (
                    <p className="mt-1 text-xs text-danger">{errors.name ?? 'Your group needs a name.'}</p>
                )}

                <Field
                    label="Tagline"
                    length={form.tagline.length}
                    limit={LIMITS.tagline}
                    hint="Shown under the name on group cards and invites."
                >
                    <input
                        value={form.tagline}
                        maxLength={LIMITS.tagline}
                        onChange={(event) => update('tagline', event.target.value)}
                        className={fieldClass}
                    />
                </Field>

                <Field label="Description" length={form.description.length} limit={LIMITS.description}>
                    <textarea
                        value={form.description}
                        maxLength={LIMITS.description}
                        rows={4}
                        onChange={(event) => update('description', event.target.value)}
                        className={cn(fieldClass, 'resize-none')}
                    />
                </Field>

                <Field label="Category">
                    <select
                        value={form.category}
                        onChange={(event) => update('category', event.target.value)}
                        className={fieldClass}
                    >
                        {profile.categories.map((category) => (
                            <option key={category}>{category}</option>
                        ))}
                    </select>
                </Field>

                <div className="mt-6 flex flex-wrap items-center gap-2">
                    <Button size="sm" disabled={!canSave} loading={saving} loadingText="Saving…" onClick={save}>
                        Save changes
                    </Button>
                    <Button variant="neutral" size="sm" disabled={!changed || saving} onClick={() => setForm(initial)}>
                        Discard
                    </Button>
                    <span className={cn('ml-auto text-xs', saveFailed ? 'text-danger' : 'text-muted')}>
                        {saveFailed ? 'Couldn’t save. Try again.' : changed ? 'Unsaved changes' : lastSaved}
                    </span>
                </div>
            </Panel>

            <div>
                <p className="mb-2 text-xs font-semibold text-muted">Preview · group card</p>
                <article className="overflow-hidden rounded-card border border-divider bg-white">
                    <Cover url={form.coverUrl} kind={profile.kind} className="h-24" />
                    <div className="p-4">
                        <div className="flex items-center gap-3">
                            <GroupLogo src={form.logoUrl} className="size-10 rounded-xl" />
                            <h3 className="truncate text-base leading-tight text-ink">{form.name || 'Group name'}</h3>
                        </div>
                        <p className="mt-3 text-xs text-muted">{form.tagline}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <Pill>{group.visibility} group</Pill>
                            <Pill>{profile.member_count} members</Pill>
                            <Pill>{form.category}</Pill>
                        </div>
                    </div>
                </article>
            </div>
        </div>
    );
}

/** The saved profile as the form's starting values. */
function toForm(profile) {
    return {
        name: profile.name,
        tagline: profile.tagline,
        description: profile.description,
        category: profile.category,
        coverUrl: profile.cover_url,
        coverFile: null,
        logoUrl: profile.logo_url,
        logoFile: null,
    };
}

/** The cover being edited, or the default art when there is none. */
function Cover({ url, kind, className }) {
    return <GroupCover src={url} tone={kind === 'community' ? 'navy' : 'teal'} className={className} />;
}

/** A button that opens the file picker for one JPG or PNG image. */
function UploadButton({ label, onPick }) {
    const input = useRef(null);

    return (
        <>
            <Button variant="neutral" size="sm" onClick={() => input.current.click()}>
                {label}
            </Button>
            <input
                ref={input}
                type="file"
                accept={IMAGE_TYPES.join(',')}
                className="hidden"
                onChange={(event) => {
                    onPick(event.target.files[0]);
                    // Lets the same file be picked again after "Remove".
                    event.target.value = '';
                }}
            />
        </>
    );
}

/** Outlined red "Remove" button. */
function RemoveButton({ disabled, onClick }) {
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            className="h-9 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-danger hover:bg-canvas disabled:opacity-40"
        >
            Remove
        </button>
    );
}

/** Label, character counter, the field itself and an optional hint. */
function Field({ label, length, limit, hint, children }) {
    return (
        <label className="mt-5 block">
            <span className="flex justify-between text-sm font-semibold text-ink">
                {label}
                {limit && (
                    <span className="text-xs font-normal text-muted tabular-nums">
                        {length} / {limit}
                    </span>
                )}
            </span>
            <span className="mt-2 block">{children}</span>
            {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
        </label>
    );
}

/** The form as text, to tell if anything changed. Picked files are left out (the new image url already shows it). */
function asText(profile) {
    return JSON.stringify(profile, (key, value) => (key.endsWith('File') ? undefined : value));
}
