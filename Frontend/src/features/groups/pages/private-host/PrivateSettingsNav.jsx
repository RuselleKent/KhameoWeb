// FRONTEND ONLY: no backend yet (the dates come from getSettingsSummary in privateSettings.api.js).
// Left menu of a private group's History & settings. Danger zone and All history show once you open
// Access and community (and stay while you're on them), like the design.

import { useEffect, useState } from 'react';
import { NavLink, useLocation, useParams } from 'react-router-dom';
import { cn } from '../../../../lib/utils';
import { formatShortDay } from '../../../home/dates';
import { getSettingsSummary } from './privateSettings.api';

const BASIC = [
    { to: '', label: 'Group profile', date: 'profile_updated_at' },
    { to: 'welcome', label: 'Welcome screen', date: 'welcome_updated_at' },
    { to: 'access', label: 'Access and community', date: 'access_updated_at' },
];

const MORE = [
    { to: 'danger', label: 'Danger zone' },
    { to: 'history', label: 'All history', count: 'history_count' },
];

export default function PrivateSettingsNav() {
    const { groupId } = useParams();
    const { pathname } = useLocation();
    const summary = useSummary(groupId);
    const base = `/groups/${groupId}/settings`;
    const page = pathname.split('/settings')[1]?.replace(/^\//, '') ?? '';
    const items = ['access', 'danger', 'history'].includes(page) ? [...BASIC, ...MORE] : BASIC;

    return (
        <nav aria-label="Settings sections" className="rounded-card border border-divider bg-white p-2">
            {items.map((item) => (
                <NavLink
                    key={item.label}
                    to={item.to ? `${base}/${item.to}` : base}
                    end
                    className={({ isActive }) =>
                        cn(
                            'flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                            isActive ? 'bg-accent-soft font-semibold text-[#B84A0F]' : 'text-ink hover:bg-canvas',
                        )
                    }
                >
                    <span className="whitespace-nowrap">{item.label}</span>
                    <span className="text-[11px] font-normal text-muted">{detail(item, summary)}</span>
                </NavLink>
            ))}
        </nav>
    );
}

/** "Oct 25" for a page's last change, "48 events" for the history, "–" for the danger zone. */
function detail(item, summary) {
    if (!summary) return '';
    if (item.date) return summary[item.date] ? formatShortDay(summary[item.date]) : '–';
    if (item.count) return `${summary[item.count]} events`;
    return '–';
}

function useSummary(groupId) {
    const [summary, setSummary] = useState(null);

    useEffect(() => {
        let active = true;
        getSettingsSummary(groupId)
            .then((data) => active && setSummary(data))
            .catch(() => active && setSummary(null));
        return () => {
            active = false;
        };
    }, [groupId]);

    return summary;
}