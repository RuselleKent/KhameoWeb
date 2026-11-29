// FRONTEND ONLY: Settings / Access & activity for the Primary Host of a public group
// (/groups/:groupId/settings/access). Switches only change this screen.
// BACKEND: load the group's settings into `settings`, and save each switch when it changes.

import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import Panel from '../../components/Panel';
import SettingsNav from '../../components/SettingsNav';
import Toggle from '../../components/Toggle';
import { PUBLIC_HOST_SETTINGS } from './settingsSections';

/** Who can find and join the group, and how activities and slots work. */
export default function PublicHostAccessSettings() {
    const { group } = useOutletContext();
    const [settings, setSettings] = useState(SAMPLE_SETTINGS);

    return (
        <div className="grid grid-cols-[220px_1fr] items-start gap-4">
            <SettingsNav sections={PUBLIC_HOST_SETTINGS} />

            <Panel title="Access & activity" subtitle="Who can find the group, who admits members and how slots work.">
                <ul className="mt-3">
                    {SETTING_ROWS.map((row) => (
                        <li key={row.key} className="flex items-center gap-4 border-t border-divider py-3">
                            <span className="w-64 shrink-0 text-sm font-semibold text-ink">{row.label}</span>
                            <span className="flex-1 text-xs text-muted">
                                {row.description.replace('{group}', group.name)}
                            </span>
                            <Toggle
                                label={row.label}
                                checked={settings[row.key]}
                                onChange={(value) => setSettings((current) => ({ ...current, [row.key]: value }))}
                            />
                        </li>
                    ))}
                </ul>
            </Panel>
        </div>
    );
}

// The switches. `key` matches the setting's name in SAMPLE_SETTINGS (and the API).
const SETTING_ROWS = [
    { key: 'listedInDiscover', label: 'Listed in Discover', description: 'Anyone can find {group}.' },
    {
        key: 'inviteLinkAdmits',
        label: 'Admit members (invite link)',
        description: 'Only you, the Primary Host, admit members through your one invite link.',
    },
    {
        key: 'defaultSlots',
        label: 'Slots on new activities',
        description: 'Default 12 slots, waitlist on, release unused slots.',
    },
    {
        key: 'coHostManagesSlots',
        label: 'Co-Host can manage slots',
        description: 'Release slots and move people from the waitlist.',
    },
    {
        key: 'coachQuestionsNeedPublishing',
        label: 'Coach Questions need publishing',
        description: 'A Host or Co-Host publishes each Question.',
    },
];

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder settings. Replace with the group's settings from the backend.
// ---------------------------------------------------------------------------

const SAMPLE_SETTINGS = {
    listedInDiscover: true,
    inviteLinkAdmits: true,
    defaultSlots: true,
    coHostManagesSlots: true,
    coachQuestionsNeedPublishing: true,
};