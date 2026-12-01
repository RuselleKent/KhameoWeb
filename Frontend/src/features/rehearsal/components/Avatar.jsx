// FRONTEND ONLY: no backend yet. A round photo, or initials on a colour picked from the name.

import { cn } from '../../../lib/utils';

const COLOURS = [
    'bg-brand-soft text-brand',
    'bg-accent-soft text-[#B84A0F]',
    'bg-[#E6ECFA] text-[#3756A6]',
    'bg-[#EFE9F7] text-[#6B4FA0]',
];

function initials(name) {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join('');
}

function colourFor(name) {
    const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
    return COLOURS[sum % COLOURS.length];
}

/** <Avatar person={{ name, avatar_url }} className="size-8" /> */
export default function Avatar({ person, className = 'size-8 text-xs' }) {
    if (person.avatar_url) {
        return <img src={person.avatar_url} alt="" className={cn('shrink-0 rounded-full object-cover', className)} />;
    }
    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid shrink-0 place-items-center rounded-full font-semibold',
                colourFor(person.name),
                className,
            )}
        >
            {initials(person.name)}
        </span>
    );
}

/** Overlapping avatars, e.g. who has joined. */
export function AvatarStack({ people, max = 5 }) {
    return (
        <span className="flex -space-x-2">
            {people.slice(0, max).map((person) => (
                <Avatar key={person.id} person={person} className="size-8 text-[11px] ring-2 ring-white/80" />
            ))}
        </span>
    );
}