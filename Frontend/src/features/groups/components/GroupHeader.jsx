// FRONTEND ONLY: group banner. No backend calls.

import { GraduationCap } from 'lucide-react';
import Button from '../../../components/ui/Button';
import GroupCover from './GroupCover';

/**
 * Banner at the top of a group dashboard: the cover, then a strip with the
 * group icon, name, details and the Host buttons.
 * `newActivityTo` is where "New activity" goes (the Create a group activity wizard).
 * `showTemplates` adds "Saved templates" (used on the Activities page).
 */
export default function GroupHeader({ group, newActivityTo, showTemplates = false }) {
    const details = [
        `${group.visibility} group`,
        group.organization,
        `${group.memberCount} members`,
        `Primary Host ${group.primaryHost}`,
    ];

    return (
        <header className="overflow-hidden rounded-card bg-brand-dark text-white">
            <GroupCover className="h-24">
                <span className="absolute top-3 left-3 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    {group.visibility} group
                </span>
            </GroupCover>

            <div className="flex items-center gap-4 px-3 py-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand">
                    <GraduationCap aria-hidden="true" className="size-5" />
                </span>

                <div className="min-w-0 flex-1">
                    <h1 className="truncate text-xl leading-tight">{group.name}</h1>
                    <p className="mt-1 truncate text-xs text-white/70">{details.join(' · ')}</p>
                </div>

                <div className="flex shrink-0 gap-2">
                    {showTemplates && (
                        // FRONTEND ONLY: the templates screen isn't built yet.
                        <Button variant="neutral" size="sm">
                            Saved templates
                        </Button>
                    )}
                    <Button to={newActivityTo} variant="neutral" size="sm">
                        New activity
                    </Button>
                </div>
            </div>
        </header>
    );
}