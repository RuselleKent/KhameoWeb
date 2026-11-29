// FRONTEND ONLY: Settings / Group profile for the Primary Host of a public group (/groups/:groupId/settings).
// Sample data is at the bottom. "Save changes" only keeps the changes on this screen.
// BACKEND: load the profile into SAMPLE_PROFILE's shape. On save, send `name`, `tagline`, `description`,
// `tags` (split on "·" or ",") and, when they changed, the `coverFile` / `logoFile` uploads
// (a null url with no file means "removed").

import { useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import GroupCover from '../../components/GroupCover';
import GroupLogo from '../../components/GroupLogo';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import SettingsNav from '../../components/SettingsNav';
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

/** Cover, logo, name, tagline, description and tags, with a live preview of the group card. */
export default function PublicHostSettings() {
    const { group } = useOutletContext();
    const [saved, setSaved] = useState(SAMPLE_PROFILE);
    const [form, setForm] = useState(SAMPLE_PROFILE);
    const [lastSaved, setLastSaved] = useState(SAMPLE_LAST_SAVED);
    const [uploadError, setUploadError] = useState({ cover: '', logo: '' });

    const changed = asText(form) !== asText(saved);
    const canSave = changed && form.name.trim().length > 0;

    function update(field, value) {
        setForm((values) => ({ ...values, [field]: value }));
    }

    /** Checks the picked image and shows it right away. The file itself is kept for the backend upload. */
    function pickImage(kind, file) {
        if (!file) return;
        const { maxMb } = UPLOADS[kind];
        if (!IMAGE_TYPES.includes(file.type)) {
            setUploadError((errors) => ({ ...errors, [kind]: 'Use a JPG or PNG image.' }));
            return;
        }
        if (file.size > maxMb * 1024 * 1024) {
            setUploadError((errors) => ({ ...errors, [kind]: `That image is over ${maxMb} MB.` }));
            return;
        }
        setUploadError((errors) => ({ ...errors, [kind]: '' }));
        setForm((values) => ({ ...values, [`${kind}Url`]: URL.createObjectURL(file), [`${kind}File`]: file }));
    }

    function removeImage(kind) {
        setUploadError((errors) => ({ ...errors, [kind]: '' }));
        setForm((values) => ({ ...values, [`${kind}Url`]: null, [`${kind}File`]: null }));
    }

    // FRONTEND ONLY: keeps the changes on this screen. BACKEND: send the profile, then use the saved one it returns.
    function save() {
        setSaved(form);
        setLastSaved('Saved just now');
    }

    function discard() {
        setForm(saved);
        setUploadError({ cover: '', logo: '' });
    }

    return (
        <div className="grid grid-cols-[220px_1fr_340px] items-start gap-4">
            <SettingsNav sections={PUBLIC_HOST_SETTINGS} />

            <Panel
                title="Group profile"
                subtitle="How your group looks to everyone in Groups, Discover and on invites. Only the Primary Host can change it."
            >
                <p className="mt-5 text-sm font-semibold text-ink">Cover image</p>
                <Cover url={form.coverUrl} className="mt-2 h-44 rounded-xl" />
                <div className="mt-3 flex items-center gap-2">
                    <UploadButton label="Upload cover" onPick={(file) => pickImage('cover', file)} />
                    <RemoveButton disabled={!form.coverUrl} onClick={() => removeImage('cover')} />
                    <span className="ml-auto text-xs text-muted">{UPLOADS.cover.hint}</span>
                </div>
                {uploadError.cover && <p className="mt-1 text-xs text-danger">{uploadError.cover}</p>}

                <div className="mt-5 flex items-center gap-4">
                    <GroupLogo src={form.logoUrl} className="size-20 rounded-2xl" />
                    <div>
                        <p className="text-sm font-semibold text-ink">Group logo</p>
                        <div className="mt-2 flex gap-2">
                            <UploadButton label="Upload logo" onPick={(file) => pickImage('logo', file)} />
                            <RemoveButton disabled={!form.logoUrl} onClick={() => removeImage('logo')} />
                        </div>
                        <p className="mt-2 text-xs text-muted">{UPLOADS.logo.hint}</p>
                        {uploadError.logo && <p className="mt-1 text-xs text-danger">{uploadError.logo}</p>}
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
                {!form.name.trim() && <p className="mt-1 text-xs text-danger">Your group needs a name.</p>}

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

                <Field label="Tags" hint="Separate tags with a · or a comma.">
                    <input
                        value={form.tags}
                        onChange={(event) => update('tags', event.target.value)}
                        className={fieldClass}
                    />
                </Field>

                <div className="mt-6 flex flex-wrap items-center gap-2">
                    <Button size="sm" disabled={!canSave} onClick={save}>
                        Save changes
                    </Button>
                    <Button variant="neutral" size="sm" disabled={!changed} onClick={discard}>
                        Discard
                    </Button>
                    <span className="ml-auto text-xs text-muted">{changed ? 'Unsaved changes' : lastSaved}</span>
                </div>
            </Panel>

            <div>
                <p className="mb-2 text-xs font-semibold text-muted">Preview · group card</p>
                <article className="overflow-hidden rounded-card border border-divider bg-white">
                    <Cover url={form.coverUrl} className="h-24" />
                    <div className="p-4">
                        <div className="flex items-center gap-3">
                            <GroupLogo src={form.logoUrl} className="size-10 rounded-xl" />
                            <h3 className="truncate text-base leading-tight text-ink">{form.name || 'Group name'}</h3>
                        </div>
                        <p className="mt-3 text-xs text-muted">{form.tagline}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <Pill>{group.visibility} group</Pill>
                            <Pill>{group.memberCount} members</Pill>
                        </div>
                    </div>
                </article>
            </div>
        </div>
    );
}

/** The uploaded cover, or the default navy art when there is none. */
function Cover({ url, className }) {
    return url ? (
        <img src={url} alt="" className={cn('w-full object-cover', className)} />
    ) : (
        <GroupCover tone="navy" className={className} />
    );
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

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// `coverUrl` / `logoUrl`: the saved images (null shows the default art). `coverFile` / `logoFile`: new uploads.
// ---------------------------------------------------------------------------

const SAMPLE_LAST_SAVED = 'Last saved Nov 10, 2026 by Jane Cruz';

const SAMPLE_PROFILE = {
    coverUrl: null,
    coverFile: null,
    logoUrl: null,
    logoFile: null,
    name: 'Sta. Maria Open Mic',
    tagline: 'A weekly open mic for anyone who wants stage time.',
    description:
        'Every Monday our Coach shares a short speaking prompt. Join an activity, record your take in audio, and clap for each other in the feed. No scores, just practice and kind feedback.',
    tags: 'Storytelling · Impromptu · Spoken word',
};