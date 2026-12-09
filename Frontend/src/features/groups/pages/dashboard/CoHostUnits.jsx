// Units (/groups/:groupId/units) for a Co-Host of a private group: only the Units the Primary Host assigned
// to them, from getUnits() in units.api.js (docs/api-units.md section 1, staff view). Below the cards: the
// members of one Unit. Co-Hosts can't create or close Units.

import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { formatShortDay } from '../../../home/dates';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import UnitCard from '../../components/UnitCard';
import { UNIT_STATUS, namesOrDash } from '../../components/unitStatus';
import { getUnits } from '../../units.api';

export default function CoHostUnits() {
    const { group } = useOutletContext();
    const load = useCallback(() => getUnits(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="your Units">
            {data && <UnitsView group={group} units={data.units} />}
        </PageState>
    );
}

function UnitsView({ group, units }) {
    const [selectedId, setSelectedId] = useState(units[0]?.id ?? null);
    const selected = units.find((unit) => unit.id === selectedId);
    const base = `/groups/${group.id}/units`;

    if (units.length === 0) {
        return (
            <Panel className="py-10 text-center">
                <p className="text-sm font-semibold text-ink">You aren’t assigned to a Unit yet</p>
                <p className="mt-1 text-sm text-muted">The Primary Host assigns Co-Hosts to Units in Members & hosts.</p>
            </Panel>
        );
    }

    return (
        <div className="space-y-4">
            <p className="rounded-xl bg-divider/50 px-4 py-3 text-xs text-ink">
                You supervise only the Units the Primary Host assigned to you.
                {group.permissions.approve_requests ? ' You can approve members for these Units.' : ''} You can’t create
                or close Units.
            </p>

            <div className="grid grid-cols-2 gap-4">
                {units.map((unit) => (
                    <UnitCard
                        key={unit.id}
                        unit={{ ...unit, status: UNIT_STATUS[unit.status].label }}
                        statusTone={UNIT_STATUS[unit.status].tone}
                        rows={[
                            ['Members', unit.member_count],
                            ['Coach', namesOrDash(unit.coaches)],
                            ['Activities', `${unit.open_activities} open`],
                            ['Join requests', unit.pending_requests],
                        ]}
                        topThree={unit.top_three}
                        actions={
                            <>
                                <Button to={`${base}/${unit.id}`} variant="neutral" size="sm">
                                    {unit.pending_requests ? 'Join requests' : 'Open Unit'}
                                </Button>
                                <div className="flex gap-2">
                                    <Button to={`${base}/${unit.id}?view=leaderboard`} size="sm">
                                        Leaderboard
                                    </Button>
                                    <Button to={`/groups/${group.id}/analytics`} size="sm">
                                        Unit analytics
                                    </Button>
                                </div>
                            </>
                        }
                    />
                ))}
            </div>

            {selected && (
                <Panel
                    title={`Members · ${selected.name}`}
                    subtitle="Staff aren’t listed or ranked here."
                    action={
                        <div role="group" aria-label="Show members of" className="flex gap-1 rounded-lg bg-canvas p-1">
                            {units.map((unit) => (
                                <button
                                    key={unit.id}
                                    type="button"
                                    aria-pressed={unit.id === selectedId}
                                    onClick={() => setSelectedId(unit.id)}
                                    className={cn(
                                        'h-7 rounded-md px-2.5 text-xs font-semibold transition-colors',
                                        unit.id === selectedId ? 'bg-brand text-white' : 'text-muted hover:text-ink',
                                    )}
                                >
                                    {unit.name}
                                </button>
                            ))}
                        </div>
                    }
                >
                    {selected.members.length > 0 ? (
                        <table className="mt-4 w-full text-sm">
                            <thead>
                                <tr className="border-y border-divider text-left text-xs text-muted">
                                    <th className="py-2.5 font-normal">Member</th>
                                    <th className="w-32 py-2.5 font-normal">Joined</th>
                                    <th className="w-24 py-2.5 font-normal">Done</th>
                                    <th className="w-24 py-2.5 text-right font-normal">Average</th>
                                </tr>
                            </thead>
                            <tbody>
                                {selected.members.map((member) => (
                                    <tr key={member.id} className="border-b border-divider">
                                        <td className="py-3 text-ink">{member.name}</td>
                                        <td className="py-3 text-ink">{formatShortDay(member.joined_at)}</td>
                                        <td className="py-3 text-ink tabular-nums">
                                            {member.done} of {member.total}
                                        </td>
                                        <td className="py-3 text-right font-semibold text-ink tabular-nums">
                                            {member.average ?? '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="mt-4 text-sm text-muted">No Members in this Unit yet.</p>
                    )}
                </Panel>
            )}
        </div>
    );
}
