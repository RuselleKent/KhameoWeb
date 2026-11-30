// Settings / Group access (/settings/groups): your role in each group, and the host verification you still owe.
// Loads with getGroupAccess(); "Leave" calls leaveGroup() (see settings.api.js).
// "Verify" and "Continue verification" open the existing Host application pages.

import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import LoadState from '../components/LoadState';
import { getGroupAccess, leaveGroup } from '../settings.api';
import useLoad from '../useLoad';

const VERIFY_PATH = '/host-application';

// How each status reads, and its colour.
const STATUS = {
    active: { label: 'Active', tone: 'success' },
    verification_pending: { label: 'Verification pending', tone: 'warning' },
};

// Colour of each verification step.
const STEP_STYLES = {
    done: 'bg-brand-soft text-brand-dark',
    in_progress: 'bg-[#FDEBD9] text-[#B84A0F]',
    todo: 'bg-canvas text-muted',
};

/** Table of your groups, plus the verification steps when a private group is waiting on you. */
export default function GroupAccessSettings() {
    const { refreshSummary } = useOutletContext();
    const { data, setData, loading, error, reload } = useLoad(getGroupAccess);
    const [leaving, setLeaving] = useState(null);
    const [busy, setBusy] = useState(false);
    const [leaveError, setLeaveError] = useState('');

    async function confirmLeave() {
        setBusy(true);
        setLeaveError('');
        try {
            await leaveGroup(leaving.id);
            setData((current) => ({
                groups: current.groups.filter((group) => group.id !== leaving.id),
                verification: current.verification?.group_id === leaving.id ? null : current.verification,
            }));
            setLeaving(null);
            // The group count on the right changes too.
            refreshSummary();
        } catch {
            setLeaveError('Couldn’t leave the group. Try again.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <LoadState loading={loading} error={error} onRetry={reload}>
            {data && (
                <Panel
                    title="Group access"
                    subtitle="Your role in each group decides what you can do there. Hosting a private group requires verification."
                >
                    {data.groups.length === 0 ? (
                        <p className="mt-4 border-t border-divider py-8 text-center text-sm text-muted">
                            You’re not in any groups yet.
                        </p>
                    ) : (
                        <table className="mt-4 w-full text-left text-sm">
                            <thead className="text-xs whitespace-nowrap text-muted">
                                <tr>
                                    <th className="py-2 font-normal">Group</th>
                                    <th className="py-2 font-normal">Privacy</th>
                                    <th className="py-2 font-normal">Your role</th>
                                    <th className="py-2 font-normal">Status</th>
                                    <th className="py-2 font-normal">How you joined</th>
                                    <th className="py-2">
                                        <span className="sr-only">Action</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.groups.map((group) => {
                                    const pending = group.status === 'verification_pending';
                                    return (
                                        <tr key={group.id} className="border-t border-divider">
                                            <td className="py-3 pr-3 font-semibold text-ink">{group.name}</td>
                                            <td className="py-3 pr-3 text-xs text-ink">{group.privacy}</td>
                                            <td className="py-3">
                                                <Pill tone={group.role === 'Host' ? 'success' : 'neutral'}>
                                                    {group.role}
                                                </Pill>
                                            </td>
                                            <td className="py-3">
                                                <Pill tone={STATUS[group.status]?.tone}>
                                                    {STATUS[group.status]?.label}
                                                </Pill>
                                                {pending && (
                                                    <Link
                                                        to={VERIFY_PATH}
                                                        className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                                                    >
                                                        Verify to host
                                                        <ArrowRight aria-hidden="true" className="size-3" />
                                                    </Link>
                                                )}
                                            </td>
                                            <td className="py-3 text-xs text-ink">{group.joined_via}</td>
                                            <td className="py-3 text-right">
                                                {pending ? (
                                                    <Button to={VERIFY_PATH} size="sm">
                                                        Verify
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        variant="neutral"
                                                        size="sm"
                                                        onClick={() => setLeaving(group)}
                                                    >
                                                        Leave
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}

                    {data.verification && <Verification verification={data.verification} />}

                    <ConfirmDialog
                        open={Boolean(leaving)}
                        title={`Leave ${leaving?.name ?? 'this group'}?`}
                        confirmLabel="Leave group"
                        loading={busy}
                        loadingText="Leaving…"
                        onCancel={() => setLeaving(null)}
                        onConfirm={confirmLeave}
                    >
                        You’ll lose your activity slots and drafts there. {leaveError}
                    </ConfirmDialog>
                </Panel>
            )}
        </LoadState>
    );
}

/** The open host verification: what it's for, its steps, and a way back into it. */
function Verification({ verification }) {
    return (
        <section className="mt-4 flex items-center gap-4 rounded-xl border border-accent/30 bg-accent-soft p-4">
            <div className="flex-1">
                <h3 className="text-sm font-semibold text-ink">Verify to host {verification.group_name}</h3>
                <p className="mt-1 text-xs text-muted">
                    Private groups need a verified host. Submit your school email and an authorization letter from your
                    adviser or org head. Members can’t join until you’re verified. Review takes 1–2 school days.
                </p>
                <ol className="mt-3 flex flex-wrap gap-2">
                    {verification.steps.map((step, index) => (
                        <li
                            key={step.label}
                            className={cn(
                                'flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold',
                                STEP_STYLES[step.state],
                            )}
                        >
                            {step.state === 'done' && <Check aria-hidden="true" className="size-3" />}
                            {index + 1}. {step.label}
                            {step.state === 'in_progress' && ' · In progress'}
                        </li>
                    ))}
                </ol>
            </div>
            <Button to={VERIFY_PATH} size="sm">
                Continue verification
            </Button>
        </section>
    );
}