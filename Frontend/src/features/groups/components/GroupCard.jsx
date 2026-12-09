// One compact card on the Groups page ("My groups"). Its data comes from getMyGroups() in groups.api.js.
// Sized so four fit in a row on desktop.

import { GraduationCap, Mic, Users } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import GroupChip from './GroupChip';

// Icon tiles until groups can upload their own logo.
const GROUP_ICONS = {
    school: { Icon: GraduationCap, tile: 'bg-brand text-white' },
    mic: { Icon: Mic, tile: 'bg-[#F6B21B] text-ink' },
    default: { Icon: Users, tile: 'bg-brand-soft text-brand' },
};

/**
 * One group card: cover, icon, name, visibility and role chips,
 * member count and the "Open dashboard" button.
 * `hosting` is true when the user is the group's Primary Host or a Co-Host.
 */
export default function GroupCard({ group, hosting }) {
    const { Icon, tile } = GROUP_ICONS[group.icon] ?? GROUP_ICONS.default;

    return (
        <article className="flex flex-col overflow-hidden rounded-card border border-divider bg-white">
            {/* Cover: a brand gradient until groups can upload a cover photo. */}
            <div
                aria-hidden="true"
                className={cn(
                    'h-16 bg-linear-to-br',
                    hosting ? 'from-brand to-brand-dark' : 'from-accent/70 to-accent',
                )}
            />

            <div className="flex flex-1 flex-col px-4 pb-4">
                {group.logoUrl ? (
                    <img
                        src={group.logoUrl}
                        alt=""
                        className="relative z-10 -mt-7 size-14 rounded-xl border-[3px] border-white object-cover"
                    />
                ) : (
                    <span
                        className={cn(
                            'relative z-10 -mt-7 grid size-14 place-items-center rounded-xl border-[3px] border-white',
                            tile,
                        )}
                    >
                        <Icon aria-hidden="true" className="size-6" />
                    </span>
                )}

                <h2 className="mt-2.5 line-clamp-2 text-base leading-snug text-ink">{group.name}</h2>

                <div className="mt-2 flex flex-wrap gap-1.5">
                    <GroupChip>{group.visibility}</GroupChip>
                    <GroupChip highlight>{group.role}</GroupChip>
                </div>

                {/* flex-1 pushes the button down so buttons in one row line up. */}
                <p className="mt-2 flex-1 text-xs text-muted">
                    {group.memberCount} {group.memberCount === 1 ? 'member' : 'members'}
                </p>

                <Button to={`/groups/${group.id}`} variant="accent" size="sm" className="mt-4 w-full">
                    Open dashboard
                </Button>
            </div>
        </article>
    );
}
