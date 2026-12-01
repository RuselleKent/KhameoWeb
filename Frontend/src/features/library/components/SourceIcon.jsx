// FRONTEND ONLY: no backend yet. The small square in front of a session: mic, people, or the group's logo.

import { cn } from '../../../lib/utils';
import GroupLogo from '../../groups/components/GroupLogo';
import { SESSION_KINDS } from '../sessions';

/**
 * <SourceIcon kind="solo" />, or for a group <SourceIcon kind="group" logoUrl={group.logo_url} />.
 * Size it with className (default size-8).
 */
export default function SourceIcon({ kind, logoUrl, className = 'size-8 rounded-lg' }) {
    if (kind === 'group') {
        return <GroupLogo src={logoUrl} className={className} iconClassName="size-1/2" />;
    }

    const config = SESSION_KINDS[kind] ?? SESSION_KINDS.solo;
    const Icon = config.icon;

    return (
        <span className={cn('grid shrink-0 place-items-center', config.badge, className)}>
            <Icon aria-hidden="true" className="size-1/2" />
        </span>
    );
}