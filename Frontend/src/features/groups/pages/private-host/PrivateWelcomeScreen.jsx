// FRONTEND ONLY: no backend yet (getWelcomeScreen / saveWelcomeScreen in privateSettings.api.js use sample data).
// Settings / Welcome screen for the Primary Host of a private group (/groups/:groupId/settings/welcome).
// It reuses the public group's welcome screen editor with this group's menu, data and saving.

import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { formatLongDate } from '../../../home/dates';
import LoadState from '../../../settings/components/LoadState';
import useLoad from '../../../settings/useLoad';
import PublicHostWelcomeScreen from '../public-host/PublicHostWelcomeScreen';
import PrivateSettingsNav from './PrivateSettingsNav';
import { getWelcomeScreen, saveWelcomeScreen } from './privateSettings.api';

export default function PrivateWelcomeScreen() {
    const { groupId } = useParams();
    const load = useCallback(() => getWelcomeScreen(groupId), [groupId]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <LoadState loading={loading} error={error} onRetry={reload}>
            {data && (
                <PublicHostWelcomeScreen
                    nav={<PrivateSettingsNav />}
                    initial={withoutDate(data)}
                    savedLabel={`Last saved ${formatLongDate(data.updated_at)}`}
                    onSave={(welcome) => saveWelcomeScreen(groupId, welcome)}
                />
            )}
        </LoadState>
    );
}

/** The editor compares fields to spot changes, so the date is left out. */
function withoutDate(welcome) {
    // eslint-disable-next-line no-unused-vars
    const { updated_at, ...fields } = welcome;
    return fields;
}