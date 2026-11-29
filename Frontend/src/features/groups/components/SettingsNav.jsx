// FRONTEND ONLY: left menu of the Settings pages. No backend calls.

import { NavLink, useParams } from 'react-router-dom';
import { cn } from '../../../lib/utils';

/**
 * One link per settings page. `to` is added to /groups/:groupId/settings ('' is the first page).
 * <SettingsNav sections={[{ to: '', label: 'Group profile' }, { to: 'welcome', label: 'Welcome screen' }]} />
 */
export default function SettingsNav({ sections }) {
    const { groupId } = useParams();
    const base = `/groups/${groupId}/settings`;

    return (
        <nav aria-label="Settings sections" className="rounded-card border border-divider bg-white p-2">
            {sections.map((item) => (
                <NavLink
                    key={item.label}
                    to={item.to ? `${base}/${item.to}` : base}
                    // The first page only matches exactly, so it isn't highlighted on the others.
                    end
                    className={({ isActive }) =>
                        cn(
                            'block w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                            isActive ? 'bg-brand-soft font-semibold text-brand-dark' : 'text-ink hover:bg-canvas',
                        )
                    }
                >
                    {item.label}
                </NavLink>
            ))}
        </nav>
    );
}