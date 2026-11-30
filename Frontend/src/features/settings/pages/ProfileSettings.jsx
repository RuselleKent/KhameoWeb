// Settings / Profile identity (/settings): photo, names, email and bio.
// The profile is the signed-in user (useAuth), so nothing needs loading. Saving returns the updated user,
// which goes back into useAuth so the sidebar shows the new name and photo right away.

import { useRef, useState } from 'react';
import Button from '../../../components/ui/Button';
import { useAuth } from '../../../hooks/useAuth';
import { getFieldErrors } from '../../../lib/apiErrors';
import { formatDay } from '../../../lib/formatDate';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import { removeAvatar, updateProfile, uploadAvatar } from '../settings.api';

const LIMITS = { name: 60, display_name: 30, bio: 160 };
const AVATAR = { types: ['image/jpeg', 'image/png'], maxMb: 2 };

const fieldClass =
    'w-full rounded-xl border border-divider bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand aria-invalid:border-danger';

/** Edit how you appear across Khameo, including in groups. */
export default function ProfileSettings() {
    const { user, setUser } = useAuth();
    const saved = fromUser(user);
    const [form, setForm] = useState(saved);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [photoBusy, setPhotoBusy] = useState(false);
    const [photoError, setPhotoError] = useState('');
    const fileInput = useRef(null);

    const changed = JSON.stringify(form) !== JSON.stringify(saved);
    const nameMissing = !form.name.trim();

    function update(field, value) {
        setForm((values) => ({ ...values, [field]: value }));
        setErrors((current) => ({ ...current, [field]: undefined }));
    }

    async function save(event) {
        event.preventDefault();
        setSaving(true);
        try {
            setUser(await updateProfile(user, form));
        } catch (error) {
            setErrors(getFieldErrors(error));
        } finally {
            setSaving(false);
        }
    }

    async function pickPhoto(file) {
        if (!file) return;
        if (!AVATAR.types.includes(file.type)) return setPhotoError('Use a JPG or PNG image.');
        if (file.size > AVATAR.maxMb * 1024 * 1024) return setPhotoError(`That photo is over ${AVATAR.maxMb} MB.`);
        setPhotoError('');
        await runPhoto(() => uploadAvatar(user, file));
    }

    async function runPhoto(request) {
        setPhotoBusy(true);
        try {
            setUser(await request());
        } catch (error) {
            setPhotoError(getFieldErrors(error).avatar ?? 'Couldn’t update your photo. Try again.');
        } finally {
            setPhotoBusy(false);
        }
    }

    return (
        <Panel title="Profile identity" subtitle="How you appear across Khameo, including in groups.">
            <form onSubmit={save}>
                <div className="mt-4 flex items-center gap-4">
                    <Avatar name={user.display_name || user.name} src={user.avatar_url} />
                    <Button
                        variant="secondary"
                        size="sm"
                        loading={photoBusy}
                        loadingText="Saving…"
                        onClick={() => fileInput.current.click()}
                    >
                        Upload photo
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        disabled={!user.avatar_url || photoBusy}
                        onClick={() => runPhoto(() => removeAvatar(user))}
                    >
                        Remove
                    </Button>
                    <input
                        ref={fileInput}
                        type="file"
                        accept={AVATAR.types.join(',')}
                        className="hidden"
                        onChange={(event) => {
                            pickPhoto(event.target.files[0]);
                            event.target.value = '';
                        }}
                    />
                </div>
                {photoError && <p className="mt-2 text-xs text-danger">{photoError}</p>}

                <div className="mt-5 grid grid-cols-2 gap-3">
                    <Field label="Full name" error={errors.name ?? (nameMissing && 'Add your full name.')}>
                        <input
                            value={form.name}
                            maxLength={LIMITS.name}
                            onChange={(event) => update('name', event.target.value)}
                            aria-invalid={Boolean(errors.name) || nameMissing}
                            className={fieldClass}
                        />
                    </Field>
                    <Field label="Display name" error={errors.display_name}>
                        <input
                            value={form.display_name}
                            maxLength={LIMITS.display_name}
                            onChange={(event) => update('display_name', event.target.value)}
                            aria-invalid={Boolean(errors.display_name)}
                            className={fieldClass}
                        />
                    </Field>
                </div>

                <Field label="Email" className="mt-4">
                    {/* Changing the email needs a new verification code, so it isn't edited here. */}
                    <input value={user.email} readOnly className={cn(fieldClass, 'bg-canvas text-muted')} />
                </Field>
                {user.email_verified_at && (
                    <span className="mt-2 inline-block rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-dark">
                        Verified with a 6-digit code
                    </span>
                )}

                <Field label="Bio" error={errors.bio} className="mt-4">
                    <textarea
                        value={form.bio}
                        maxLength={LIMITS.bio}
                        rows={3}
                        onChange={(event) => update('bio', event.target.value)}
                        aria-invalid={Boolean(errors.bio)}
                        className={cn(fieldClass, 'resize-none')}
                    />
                </Field>

                <div className="mt-5 flex items-center gap-3">
                    <Button
                        type="submit"
                        size="sm"
                        loading={saving}
                        loadingText="Saving…"
                        disabled={!changed || nameMissing}
                    >
                        Save changes
                    </Button>
                    <span className="text-xs text-muted">
                        {changed
                            ? 'Unsaved changes'
                            : user.profile_updated_at && `Last updated ${formatDay(user.profile_updated_at)}`}
                    </span>
                </div>
            </form>
        </Panel>
    );
}

/** Label, the field and its error. */
function Field({ label, error, className, children }) {
    return (
        <label className={cn('block', className)}>
            <span className="mb-1.5 block text-xs font-semibold text-ink">{label}</span>
            {children}
            {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
        </label>
    );
}

/** Profile photo, or initials when there is none. */
function Avatar({ name, src }) {
    if (src) return <img src={src} alt="" className="size-16 rounded-full object-cover" />;

    const initials = (name ?? '')
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    return (
        <span className="grid size-16 place-items-center rounded-full bg-brand-soft text-lg font-semibold text-brand">
            {initials}
        </span>
    );
}

/** The editable fields, taken from the user object. */
function fromUser(user) {
    return { name: user.name ?? '', display_name: user.display_name ?? '', bio: user.bio ?? '' };
}