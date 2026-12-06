// Settings / Access & activity for the Primary Host of a public group (/groups/:groupId/settings/access):
// the group's one invite link, and how joining, slots and publishing work. Each switch saves right away
// (getAccess() and updateJoiningRules() in settings.api.js, docs/api-group-settings.md section 3).

import { useCallback, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { cn } from '../../../../lib/utils';
import useCopy from '../../../rehearsal/useCopy';
import LoadState from '../../../settings/components/LoadState';
import useLoad from '../../../settings/useLoad';
import Panel from '../../components/Panel';
import SettingsNav from '../../components/SettingsNav';
import Toggle from '../../components/Toggle';
import { getAccess, replaceStaffLink, updateJoiningRules } from '../../settings.api';
import { PUBLIC_HOST_SETTINGS } from './settingsSections';

// The switches. `key` matches the rule's name in the API.
const SETTING_ROWS = [
    { key: 'listed_in_discover', label: 'Listed in Discover', description: 'Anyone can find {group}.' },
    {
        key: 'invite_link_admits',
        label: 'Admit members (invite link)',
        description: 'Only you, the Primary Host, admit members through your one invite link. Off: the link stops working.',
    },
    {
        key: 'default_slots',
        label: 'Slots on new activities',
        description: 'Default 12 slots, waitlist on, release unused slots.',
    },
    {
        key: 'co_host_manages_slots',
        label: 'Co-Host can manage slots',
        description: 'Release slots and move people from the waitlist.',
    },
    {
        key: 'coach_questions_need_publishing',
        label: 'Coach Questions need publishing',
        description: 'A Host or Co-Host publishes each Question. Off: the Coach’s Questions open right away.',
    },
];

/** The invite link, then who can find and join the group, and how activities and slots work. */
export default function PublicHostAccessSettings() {
    const { groupId } = useParams();
    const { group } = useOutletContext();
    const load = useCallback(() => getAccess(groupId), [groupId]);
    const { data: access, setData, loading, error, reload } = useLoad(load);
    const [busy, setBusy] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [confirmReplace, setConfirmReplace] = useState(false);
    const [copied, copy] = useCopy();

    async function save(request) {
        setBusy(true);
        setSaveFailed(false);
        try {
            setData(await request());
        } catch {
            setSaveFailed(true);
        } finally {
            setBusy(false);
            setConfirmReplace(false);
        }
    }

    return (
        <div className="grid grid-cols-[220px_1fr] items-start gap-4">
            <SettingsNav sections={PUBLIC_HOST_SETTINGS} />

            <LoadState loading={loading} error={error} onRetry={reload}>
                {access && (
                    <div className="space-y-4">
                        {saveFailed && <Alert variant="error">That change didn’t save. Try again.</Alert>}

                        <Panel
                            title="Your invite link"
                            subtitle="People ask to join with this link, and you admit them from Members → Join requests."
                        >
                            <div
                                className={cn(
                                    'mt-4 flex items-center justify-between gap-3 rounded-xl bg-canvas px-4 py-3',
                                    !access.staff_link.active && 'opacity-60',
                                )}
                            >
                                <span className="truncate font-mono text-sm text-ink">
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
                            <p className="mt-2 text-xs text-muted">Code {access.staff_link.code}</p>
                            <Button
                                variant="neutral"
                                size="sm"
                                className="mt-3"
                                disabled={busy}
                                onClick={() => setConfirmReplace(true)}
                            >
                                Replace link
                            </Button>
                        </Panel>

                        <Panel
                            title="Access & activity"
                            subtitle="Who can find the group, who admits members and how slots work."
                        >
                            <ul className="mt-3">
                                {SETTING_ROWS.map((row) => (
                                    <li key={row.key} className="flex items-center gap-4 border-t border-divider py-3">
                                        <span className="w-64 shrink-0 text-sm font-semibold text-ink">{row.label}</span>
                                        <span className="flex-1 text-xs text-muted">
                                            {row.description.replace('{group}', group.name)}
                                        </span>
                                        <Toggle
                                            label={row.label}
                                            checked={access.rules[row.key]}
                                            disabled={busy}
                                            onChange={(value) =>
                                                save(() => updateJoiningRules(groupId, { [row.key]: value }))
                                            }
                                        />
                                    </li>
                                ))}
                            </ul>
                        </Panel>
                    </div>
                )}
            </LoadState>

            <ConfirmDialog
                open={confirmReplace}
                title="Replace the invite link?"
                confirmLabel="Replace link"
                loading={busy}
                loadingText="Replacing…"
                onConfirm={() => save(() => replaceStaffLink(groupId))}
                onCancel={() => setConfirmReplace(false)}
            >
                The current link stops working right away. People already in the group aren’t affected.
            </ConfirmDialog>
        </div>
    );
}
