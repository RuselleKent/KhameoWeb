// Settings / Access and community for the Primary Host of a private group (/groups/:groupId/settings/access):
// the staff link for Coaches and Co-Hosts, the joining rules and what Co-Hosts may do.
// Every change is saved right away (settings.api.js, docs/api-group-settings.md section 3).

import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import Toggle from '../../components/Toggle';
import useCopy from '../../../rehearsal/useCopy';
import LoadState from '../../../settings/components/LoadState';
import useLoad from '../../../settings/useLoad';
import PrivateSettingsNav from './PrivateSettingsNav';
import { getAccess, replaceStaffLink, setStaffLinkActive, updateJoiningRules } from '../../settings.api';

const RULES = [
    {
        key: 'unit_links_need_approval',
        label: 'Unit links: approve each member',
        hint: 'Off: anyone with a Unit link joins that Unit right away.',
    },
    { key: 'invite_by_account', label: 'Invite people directly by account', hint: 'Sends an in-app invitation.' },
    { key: 'members_see_list', label: 'Members can see the member list', hint: 'Names and roles only.' },
];

// What Co-Hosts may do in their assigned Units. Changing roles, Units, leaderboards and settings stays with you.
const CO_HOST_PERMISSIONS = [
    { key: 'co_host_approve_requests', label: 'Approve join requests', hint: 'For their own Units.' },
    { key: 'co_host_post_announcements', label: 'Post announcements', hint: 'To their Units.' },
    {
        key: 'co_host_create_activities',
        label: 'Create activities',
        hint: 'Published right away to their Units. They also approve their Coaches’ activities.',
    },
    { key: 'co_host_view_submissions', label: 'View and grade submissions', hint: 'In their Units.' },
];

export default function PrivateAccessSettings() {
    const { groupId } = useParams();
    const load = useCallback(() => getAccess(groupId), [groupId]);
    const { data: access, setData, loading, error, reload } = useLoad(load);
    const [busy, setBusy] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [confirming, setConfirming] = useState(null); // 'replace' | 'deactivate' | null
    const [copied, copy] = useCopy();

    /** Runs one change and shows the access settings the API answers with. */
    async function save(request) {
        setBusy(true);
        setSaveFailed(false);
        try {
            setData(await request());
        } catch {
            setSaveFailed(true);
        } finally {
            setBusy(false);
            setConfirming(null);
        }
    }

    return (
        <div className="grid grid-cols-[260px_1fr] items-start gap-4">
            <PrivateSettingsNav />

            <div>
                <LoadState loading={loading} error={error} onRetry={reload}>
                    {access && (
                        <div className="space-y-4">
                            {saveFailed && <Alert variant="error">That change didn’t save. Try again.</Alert>}

                            <Panel
                                title="Primary group link · staff only"
                                subtitle="Coaches and Co-Hosts join with this link. You approve each one and choose their Units."
                            >
                                <div
                                    className={cn(
                                        'mt-4 flex items-center justify-between gap-3 rounded-xl px-4 py-3',
                                        access.staff_link.active ? 'bg-canvas' : 'bg-canvas opacity-60',
                                    )}
                                >
                                    <span className="font-mono text-sm text-ink">
                                        {access.staff_link.active ? access.staff_link.url : 'Link is turned off'}
                                    </span>
                                    <Button
                                        variant="neutral"
                                        size="sm"
                                        className="h-8"
                                        disabled={!access.staff_link.active}
                                        onClick={() => copy(access.staff_link.url)}
                                    >
                                        {copied ? 'Copied' : 'Copy'}
                                    </Button>
                                </div>

                                <dl className="mt-3 divide-y divide-divider border-t border-divider text-xs">
                                    <div className="flex justify-between py-2.5">
                                        <dt className="text-muted">Member links</dt>
                                        <dd className="font-semibold text-ink">
                                            One per Unit ·{' '}
                                            <Link
                                                to={`/groups/${groupId}/units`}
                                                className="text-brand hover:underline"
                                            >
                                                managed in Units
                                            </Link>
                                        </dd>
                                    </div>
                                    <div className="flex justify-between py-2.5">
                                        <dt className="text-muted">Joining</dt>
                                        <dd className="font-semibold text-ink">
                                            {access.joining === 'approval' ? 'Needs your approval' : 'Open'}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="mt-3 flex gap-2">
                                    <Button
                                        variant="neutral"
                                        size="sm"
                                        disabled={busy}
                                        onClick={() => setConfirming('replace')}
                                    >
                                        Replace link
                                    </Button>
                                    {access.staff_link.active ? (
                                        <Button
                                            variant="neutral"
                                            size="sm"
                                            className="text-danger"
                                            disabled={busy}
                                            onClick={() => setConfirming('deactivate')}
                                        >
                                            Deactivate
                                        </Button>
                                    ) : (
                                        <Button
                                            variant="neutral"
                                            size="sm"
                                            disabled={busy}
                                            onClick={() => save(() => setStaffLinkActive(groupId, true))}
                                        >
                                            Turn the link back on
                                        </Button>
                                    )}
                                </div>
                            </Panel>

                            <Panel title="Joining rules">
                                <RuleList
                                    rules={RULES}
                                    values={access.rules}
                                    disabled={busy}
                                    onChange={(key, value) => save(() => updateJoiningRules(groupId, { [key]: value }))}
                                />
                            </Panel>

                            <Panel
                                title="Co-Host permissions"
                                subtitle="What Co-Hosts may do in the Units you assign them. They see these on their Overview."
                            >
                                <RuleList
                                    rules={CO_HOST_PERMISSIONS}
                                    values={access.rules}
                                    disabled={busy}
                                    onChange={(key, value) => save(() => updateJoiningRules(groupId, { [key]: value }))}
                                />
                            </Panel>
                        </div>
                    )}
                </LoadState>
            </div>

            <ConfirmDialog
                open={confirming === 'replace'}
                title="Replace the staff link?"
                confirmLabel="Replace link"
                loading={busy}
                loadingText="Replacing…"
                onConfirm={() => save(() => replaceStaffLink(groupId))}
                onCancel={() => setConfirming(null)}
            >
                The current link stops working right away. Share the new link with Coaches and Co-Hosts who haven’t
                joined yet.
            </ConfirmDialog>
            <ConfirmDialog
                open={confirming === 'deactivate'}
                title="Turn off the staff link?"
                confirmLabel="Deactivate"
                loading={busy}
                loadingText="Turning off…"
                onConfirm={() => save(() => setStaffLinkActive(groupId, false))}
                onCancel={() => setConfirming(null)}
            >
                Nobody can join as staff with this link until you turn it back on. People already in the group aren’t
                affected.
            </ConfirmDialog>
        </div>
    );
}

/** On/off rows with a label and a hint; each change saves right away. */
function RuleList({ rules, values, disabled, onChange }) {
    return (
        <ul className="mt-2">
            {rules.map((rule) => (
                <li key={rule.key} className="flex items-center gap-4 border-t border-divider py-3 first:border-t-0">
                    <div className="flex-1">
                        <p className="text-sm font-semibold text-ink">{rule.label}</p>
                        <p className="text-xs text-muted">{rule.hint}</p>
                    </div>
                    <Toggle
                        label={rule.label}
                        checked={values[rule.key]}
                        disabled={disabled}
                        onChange={(value) => onChange(rule.key, value)}
                    />
                </li>
            ))}
        </ul>
    );
}
