// Settings / Account and security (/settings/account): password, Google sign-in, and deleting the account.
// Loads with getSecurity(); changePassword(), disconnectGoogle() and deleteAccount() save (see settings.api.js).

import { useState } from 'react';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { useAuth } from '../../../hooks/useAuth';
import { getFieldErrors } from '../../../lib/apiErrors';
import { formatDay } from '../../../lib/formatDate';
import Modal from '../../groups/components/Modal';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import LoadState from '../components/LoadState';
import { changePassword, deleteAccount, disconnectGoogle, getSecurity } from '../settings.api';
import useLoad from '../useLoad';

const MIN_PASSWORD = 8;

/** Sign-in methods and the danger zone. */
export default function AccountSettings() {
    const { logout } = useAuth();
    const { data, setData, loading, error, reload } = useLoad(getSecurity);
    // Which pop-up is open: 'password' | 'google' | 'delete' | null.
    const [dialog, setDialog] = useState(null);
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState('');

    /** Runs one request for a confirm pop-up, then closes it. */
    async function run(request, onDone) {
        setBusy(true);
        setActionError('');
        try {
            const result = await request();
            onDone(result);
            setDialog(null);
        } catch {
            setActionError('Something went wrong. Try again.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <LoadState loading={loading} error={error} onRetry={reload}>
            {data && (
                <div className="space-y-4">
                    <Panel title="Account and security" subtitle="Sign-in methods and where you are signed in.">
                        <p className="mt-4 text-sm font-semibold text-ink">Sign-in methods</p>

                        <div className="mt-2 flex items-center justify-between gap-4 border-t border-divider py-3">
                            <div>
                                <p className="text-sm font-semibold text-ink">Email and password</p>
                                <p className="text-xs text-muted">
                                    Password last changed {formatDay(data.password_changed_at)}
                                </p>
                            </div>
                            <Button variant="neutral" size="sm" onClick={() => setDialog('password')}>
                                Change password
                            </Button>
                        </div>

                        <div className="border-t border-divider py-3">
                            <p className="text-sm font-semibold text-ink">Google account</p>
                            {data.google.connected ? (
                                <>
                                    <p className="text-xs text-muted">
                                        {data.google.email} · Account picker on every sign-in
                                    </p>
                                    <div className="mt-2 flex items-center gap-2">
                                        <Pill tone="success">Connected</Pill>
                                        <Button variant="neutral" size="sm" onClick={() => setDialog('google')}>
                                            Disconnect
                                        </Button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <p className="text-xs text-muted">
                                        Not connected. Sign in with Google once to connect it again.
                                    </p>
                                    <Pill className="mt-2">Not connected</Pill>
                                </>
                            )}
                        </div>
                    </Panel>

                    <section className="rounded-card border border-accent/40 bg-white p-5">
                        <h2 className="text-base leading-tight text-ink">Delete account</h2>
                        <p className="mt-1 text-xs text-muted">
                            Permanently removes your profile, recordings, and reports. This cannot be undone.
                        </p>
                        <Button
                            variant="neutral"
                            size="sm"
                            className="mt-3 border-danger/50! text-danger!"
                            onClick={() => setDialog('delete')}
                        >
                            Delete account
                        </Button>
                    </section>

                    <Modal
                        open={dialog === 'password'}
                        onClose={() => setDialog(null)}
                        label="Change password"
                        className="max-w-[420px]"
                    >
                        <PasswordForm
                            onCancel={() => setDialog(null)}
                            onChanged={(result) => {
                                setData((current) => ({ ...current, ...result }));
                                setDialog(null);
                            }}
                        />
                    </Modal>

                    <ConfirmDialog
                        open={dialog === 'google'}
                        title="Disconnect Google?"
                        confirmLabel="Disconnect"
                        loading={busy}
                        loadingText="Disconnecting…"
                        onCancel={() => setDialog(null)}
                        onConfirm={() =>
                            run(disconnectGoogle, (result) => setData((current) => ({ ...current, ...result })))
                        }
                    >
                        You’ll sign in with your email and password instead. {actionError}
                    </ConfirmDialog>

                    <ConfirmDialog
                        open={dialog === 'delete'}
                        title="Delete your account?"
                        confirmLabel="Delete account"
                        loading={busy}
                        loadingText="Deleting…"
                        onCancel={() => setDialog(null)}
                        // RequireAuth sends the user to /login after logout.
                        onConfirm={() => run(deleteAccount, () => logout())}
                    >
                        Your profile, recordings, and reports are removed for good. You’ll leave every group you’re in.{' '}
                        {actionError}
                    </ConfirmDialog>
                </div>
            )}
        </LoadState>
    );
}

/** Current password, new password twice. Its own component so the fields start empty each time it opens. */
function PasswordForm({ onCancel, onChanged }) {
    const [fields, setFields] = useState({ current_password: '', password: '', password_confirmation: '' });
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const tooShort = fields.password.length > 0 && fields.password.length < MIN_PASSWORD;
    const mismatch = fields.password_confirmation.length > 0 && fields.password !== fields.password_confirmation;
    const ready =
        fields.current_password && fields.password.length >= MIN_PASSWORD && !mismatch && fields.password_confirmation;

    function update(field, value) {
        setFields((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: undefined }));
    }

    async function submit(event) {
        event.preventDefault();
        setSaving(true);
        try {
            onChanged(await changePassword(fields));
        } catch (error) {
            const fieldErrors = getFieldErrors(error);
            setErrors(Object.keys(fieldErrors).length ? fieldErrors : { form: 'Couldn’t change it. Try again.' });
            setSaving(false);
        }
    }

    return (
        <form onSubmit={submit}>
            <h2 className="pr-8 text-lg leading-tight text-ink">Change password</h2>
            <PasswordField
                label="Current password"
                value={fields.current_password}
                autoComplete="current-password"
                error={errors.current_password}
                onChange={(value) => update('current_password', value)}
            />
            <PasswordField
                label="New password"
                value={fields.password}
                autoComplete="new-password"
                error={errors.password ?? (tooShort && `Use at least ${MIN_PASSWORD} characters.`)}
                onChange={(value) => update('password', value)}
            />
            <PasswordField
                label="Confirm new password"
                value={fields.password_confirmation}
                autoComplete="new-password"
                error={mismatch && 'The passwords don’t match.'}
                onChange={(value) => update('password_confirmation', value)}
            />
            {errors.form && <p className="mt-3 text-xs text-danger">{errors.form}</p>}
            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" disabled={saving} onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" loading={saving} loadingText="Saving…" disabled={!ready}>
                    Change password
                </Button>
            </div>
        </form>
    );
}

function PasswordField({ label, value, autoComplete, error, onChange }) {
    return (
        <label className="mt-4 block">
            <span className="mb-1.5 block text-xs font-semibold text-ink">{label}</span>
            <input
                type="password"
                value={value}
                autoComplete={autoComplete}
                aria-invalid={Boolean(error)}
                onChange={(event) => onChange(event.target.value)}
                className="w-full rounded-xl border border-divider bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand aria-invalid:border-danger"
            />
            {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
        </label>
    );
}