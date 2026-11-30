// Settings / Notifications (/settings/notifications): what Khameo tells you about.
// Loads with getNotificationSettings(); each switch saves on its own with updateNotificationSetting().

import { useState } from 'react';
import Panel from '../../groups/components/Panel';
import Toggle from '../../groups/components/Toggle';
import LoadState from '../components/LoadState';
import { getNotificationSettings, updateNotificationSetting } from '../settings.api';
import useLoad from '../useLoad';

// One row per setting. `key` matches the field name in the API.
const ROWS = [
    { key: 'rehearsal_reminders', label: 'Rehearsal reminders', hint: 'Before a scheduled live rehearsal.' },
    { key: 'feedback_ready', label: 'Feedback ready', hint: 'When a report or coach grade is available.' },
    { key: 'group_announcements', label: 'Group announcements', hint: 'Posts from your groups.' },
];

/** A switch per notification. It flips right away and goes back if saving fails. */
export default function NotificationSettings() {
    const { data, setData, loading, error, reload } = useLoad(getNotificationSettings);
    const [failed, setFailed] = useState('');

    async function change(key, value) {
        setFailed('');
        setData((current) => ({ ...current, [key]: value }));
        try {
            setData(await updateNotificationSetting(key, value));
        } catch {
            setData((current) => ({ ...current, [key]: !value }));
            setFailed(key);
        }
    }

    return (
        <LoadState loading={loading} error={error} onRetry={reload}>
            {data && (
                <Panel title="Notifications" subtitle="Choose what Khameo tells you about.">
                    <ul className="mt-3">
                        {ROWS.map((row) => (
                            <li key={row.key} className="flex items-center gap-4 border-t border-divider py-3">
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-ink">{row.label}</p>
                                    <p className="text-xs text-muted">{row.hint}</p>
                                    {failed === row.key && (
                                        <p className="mt-1 text-xs text-danger">Couldn’t save that. Try again.</p>
                                    )}
                                </div>
                                <Toggle
                                    label={row.label}
                                    checked={Boolean(data[row.key])}
                                    onChange={(value) => change(row.key, value)}
                                />
                            </li>
                        ))}
                    </ul>
                </Panel>
            )}
        </LoadState>
    );
}