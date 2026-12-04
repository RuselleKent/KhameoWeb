// One card on the Groups page. Its data comes from getMyGroups() in groups.api.js.

import { GraduationCap, Mic, Users } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';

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
                    'h-28 bg-linear-to-br',
                    hosting ? 'from-brand to-brand-dark' : 'from-accent/70 to-accent',
                )}
            />

            <div className="flex flex-1 flex-col px-5 pb-5">
                <span
                    className={cn(
                        '-mt-9 grid size-[72px] place-items-center rounded-2xl border-4 border-white',
                        tile,
                    )}
                >
                    <Icon aria-hidden="true" className="size-8" />
                </span>

                <h2 className="mt-3 text-lg leading-tight text-ink">{group.name}</h2>

                <div className="mt-2 flex flex-wrap gap-2">
                    <Chip>{group.visibility}</Chip>
                    <Chip highlight>{group.role}</Chip>
                </div>

                {/* flex-1 pushes the button down so buttons in one row line up. */}
                <p className="mt-3 flex-1 text-sm text-muted">
                    {group.memberCount} {group.memberCount === 1 ? 'member' : 'members'}
                </p>

                <Button to={`/groups/${group.id}`} variant="accent" size="block" className="mt-5">
                    Open dashboard
                </Button>
            </div>
        </article>
    );
}

/** Small rounded label. `highlight` is used for the user's role. */
function Chip({ highlight = false, children }) {
    return (
        <span
            className={cn(
                'rounded-full px-2.5 py-1 text-xs font-semibold',
                highlight ? 'bg-brand-soft text-brand' : 'bg-canvas text-muted',
            )}
        >
            {children}
        </span>
    );
}