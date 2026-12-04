// Units (/groups/:groupId/units): the group's Units from getUnits() in units.api.js (docs/api-units.md).

import { useCallback, useState } from 'react';
import { Plus } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import NewUnitModal from '../../components/NewUnitModal';
import Panel from '../../components/Panel';
import StaffAssignmentsModal from '../../components/StaffAssignmentsModal';
import UnitCard from '../../components/UnitCard';
import UnitInviteModal from '../../components/UnitInviteModal';
import { UNIT_STATUS, namesOrDash } from '../../components/unitStatus';
import { getUnits } from '../../units.api';

const VIEWS = [
    { id: 'current', label: 'Current units' },
    { id: 'archived', label: 'Archived' },
];

/** The group's Units, with their staff, member count and waiting requests. */
export default function GroupUnits() {
    const { group } = useOutletContext();
    const [view, setView] = useState('current');
    const [creating, setCreating] = useState(false);
    const [assigning, setAssigning] = useState(false);
    const [inviting, setInviting] = useState(null);

    const load = useCallback(() => getUnits(group.id, view), [group.id, view]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <>
            <div className="flex items-end justify-between gap-4">
                <div>
                    <h2 className="text-2xl leading-tight text-ink">Units</h2>
                    <p className="mt-1 text-xs text-muted">
                        Members join a Unit with its own code. Rankings are per Unit only; there’s no group-wide
                        ranking.
                    </p>
                </div>

                <div className="flex gap-2">
                    <Button variant="neutral" size="sm" onClick={() => setAssigning(true)}>
                        Staff and Unit assignments
                    </Button>
                    <Button size="sm" onClick={() => setCreating(true)}>
                        <Plus aria-hidden="true" className="size-4" />
                        New Unit
                    </Button>
                </div>
            </div>

            <div className="mt-4 flex gap-2">
                {VIEWS.map((option) => (
                    <button
                        key={option.id}
                        type="button"
                        aria-pressed={view === option.id}
                        onClick={() => setView(option.id)}
                        className={cn(
                            'h-8 rounded-full border px-3.5 text-xs font-semibold transition-colors',
                            view === option.id
                                ? 'border-brand bg-brand text-white'
                                : 'border-line bg-white text-ink hover:bg-canvas',
                        )}
                    >
                        {option.label}
                        {option.id === 'archived' && data?.archived_count > 0 && ` · ${data.archived_count}`}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="mt-4 grid grid-cols-3 gap-4">
                    {[1, 2, 3].map((key) => (
                        <div key={key} role="status" aria-label="Loading" className="h-[220px] animate-pulse rounded-card bg-divider/60" />
                    ))}
                </div>
            ) : error ? (
                <Panel className="mt-4 text-center">
                    <p className="text-sm font-semibold text-ink">Couldn’t load the Units.</p>
                    <Button variant="secondary" size="sm" className="mt-4" onClick={reload}>
                        Try again
                    </Button>
                </Panel>
            ) : data.units.length > 0 ? (
                <div className="mt-4 grid grid-cols-3 gap-4">
                    {data.units.map((unit) => (
                        <UnitCard
                            key={unit.id}
                            unit={{ ...unit, status: UNIT_STATUS[unit.status].label }}
                            statusTone={UNIT_STATUS[unit.status].tone}
                            rows={[
                                ['Members', unit.member_count],
                                ['Coach', namesOrDash(unit.coaches)],
                                ['Co-Host', namesOrDash(unit.co_hosts)],
                                ['Join requests', unit.pending_requests],
                            ]}
                            actions={
                                <>
                                    <Button variant="neutral" size="sm" onClick={() => setInviting(unit)}>
                                        Invite
                                    </Button>
                                    <Button to={String(unit.id)} size="sm">
                                        Open Unit
                                    </Button>
                                </>
                            }
                        />
                    ))}
                </div>
            ) : (
                <div className="mt-4 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">
                        {view === 'archived' ? 'No archived Units' : 'No Units yet'}
                    </p>
                    {view === 'current' && (
                        <>
                            <p className="mt-1 text-sm text-muted">
                                Create a Unit for each class or team. Members join it with its own code.
                            </p>
                            <Button size="sm" className="mt-4" onClick={() => setCreating(true)}>
                                New Unit
                            </Button>
                        </>
                    )}
                </div>
            )}

            <p className="mt-4 rounded-xl bg-divider/50 px-4 py-3 text-xs text-ink">
                Staff aren’t ranked. The Primary Host, Co-Hosts and Coaches appear on a leaderboard only if they also
                belong to a Unit as a Member.
            </p>

            <NewUnitModal groupId={group.id} open={creating} onClose={() => setCreating(false)} />
            <StaffAssignmentsModal
                groupId={group.id}
                open={assigning}
                onClose={() => setAssigning(false)}
                onSaved={() => {
                    setAssigning(false);
                    reload();
                }}
            />
            <UnitInviteModal unit={inviting} onClose={() => setInviting(null)} />
        </>
    );
}