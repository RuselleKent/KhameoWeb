// One public group on the Explore tab (docs/api-groups.md section 9). Same size as GroupCard: four in a row.

import { Clock, Users, Zap } from 'lucide-react';
import Button from '../../../components/ui/Button';
import GroupChip from './GroupChip';
import GroupCover from './GroupCover';
import GroupLogo from './GroupLogo';

/**
 * `onRequest` opens the "Ask to join" pop-up; `onCancel` asks before withdrawing a pending request.
 */
export default function ExploreGroupCard({ group, onRequest, onCancel }) {
    const pending = group.has_pending_request;

    return (
        <article className="flex flex-col overflow-hidden rounded-card border border-divider bg-white">
            <GroupCover src={group.cover_url} tone={group.kind === 'school' ? 'teal' : 'navy'} compact className="h-16" />

            <div className="flex flex-1 flex-col px-4 pb-4">
                <GroupLogo
                    src={group.logo_url}
                    className="relative z-10 -mt-7 size-14 rounded-xl border-[3px] border-white"
                    iconClassName="size-6"
                />

                <h2 className="mt-2.5 line-clamp-2 text-base leading-snug text-ink">{group.name}</h2>
                {group.organization && <p className="mt-0.5 truncate text-[11px] text-muted">{group.organization}</p>}

                <div className="mt-2 flex flex-wrap gap-1.5">
                    <GroupChip>{group.category}</GroupChip>
                    {pending && (
                        <GroupChip highlight className="inline-flex items-center gap-1">
                            <Clock aria-hidden="true" className="size-3" />
                            Requested
                        </GroupChip>
                    )}
                </div>

                {/* flex-1 pushes the button down so buttons in one row line up. */}
                <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{group.tagline}</p>

                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                    <span className="inline-flex items-center gap-1">
                        <Users aria-hidden="true" className="size-3.5" />
                        {group.member_count} {group.member_count === 1 ? 'member' : 'members'}
                    </span>
                    {group.open_activities > 0 && (
                        <span className="inline-flex items-center gap-1 text-brand">
                            <Zap aria-hidden="true" className="size-3.5" />
                            {group.open_activities} open
                        </span>
                    )}
                </p>

                {pending ? (
                    <Button variant="neutral" size="sm" className="mt-4 w-full" onClick={() => onCancel(group)}>
                        Withdraw request
                    </Button>
                ) : (
                    <Button variant="accent" size="sm" className="mt-4 w-full" onClick={() => onRequest(group)}>
                        Ask to join
                    </Button>
                )}
            </div>
        </article>
    );
}
