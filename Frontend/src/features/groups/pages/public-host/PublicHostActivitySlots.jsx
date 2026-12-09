// The slot board of one public-group activity (/groups/:groupId/activities/:activityId/slots): who holds each
// slot and how far they are, the waitlist, and the slot controls (Primary Host, or a Co-Host when allowed).
// Once the activity closes, its submissions are posted to the Feed from here.
// From public.api.js (docs/api-public-groups.md section 3).

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { getFieldErrors } from '../../../../lib/apiErrors';
import { formatEventTime } from '../../../../lib/formatDate';
import { formatShortDay } from '../../../home/dates';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import Modal from '../../components/Modal';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { ACTIVITY_STATES } from '../../components/activityStates';
import { formatSeconds } from '../../components/timeAgo';
import { getSlotBoard, postToFeed, promoteFromWaitlist, releaseSlot, resizeSlots } from '../../public.api';

export default function PublicHostActivitySlots() {
    const { activityId } = useParams();
    const { group, setPageCrumb } = useOutletContext();
    const load = useCallback(() => getSlotBoard(group.id, activityId), [group.id, activityId]);
    const { data, setData, loading, error, reload } = useLoad(load);

    // Breadcrumb: "Activities / Storytelling Night / Slots".
    useEffect(() => {
        setPageCrumb(`Activities / ${data?.activity.title ?? 'Activity'} / Slots`);
        return () => setPageCrumb(null);
    }, [data?.activity.title, setPageCrumb]);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the slot board">
            {data && <Board group={group} board={data} setBoard={setData} reload={reload} />}
        </PageState>
    );
}

function Board({ group, board, setBoard, reload }) {
    const { activity, slots, waitlist } = board;
    const [selected, setSelected] = useState(() => {
        const index = slots.findIndex((slot) => slot.status === 'No attempt yet');
        return index === -1 ? null : index;
    });
    const [countOpen, setCountOpen] = useState(false);
    const [confirmFeed, setConfirmFeed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState('');

    const filled = slots.filter((slot) => slot.member).length;
    const submitted = slots.filter((slot) => slot.status === 'Submitted').length;
    const isFull = filled === slots.length;
    const nextInLine = waitlist[0];
    const canMoveIn = nextInLine && (!isFull || slots.length < board.max_slots);
    const selectedSlot = selected === null ? null : slots[selected];
    const state = ACTIVITY_STATES[activity.state];
    const open = activity.state === 'open';

    async function run(request) {
        setBusy(true);
        setActionError('');
        try {
            setBoard(await request());
        } catch (failure) {
            setActionError(failure.response?.data?.message ?? 'That didn’t work. Try again.');
            reload();
        } finally {
            setBusy(false);
        }
    }

    async function publish() {
        setBusy(true);
        setActionError('');
        try {
            await postToFeed(group.id, activity.id);
            reload();
        } catch (failure) {
            setActionError(failure.response?.data?.message ?? 'Couldn’t post to the Feed. Try again.');
        } finally {
            setBusy(false);
            setConfirmFeed(false);
        }
    }

    return (
        <div className="space-y-4">
            <Link
                to={`/groups/${group.id}/activities`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
            >
                <ChevronLeft aria-hidden="true" className="size-3.5" />
                All activities
            </Link>

            <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl leading-tight text-ink">{activity.title}</h2>
                <Pill tone={state.tone}>{state.label}</Pill>
                <Pill tone={isFull ? 'danger' : 'success'}>
                    {filled} of {slots.length} slots
                </Pill>
                {waitlist.length > 0 && <Pill tone="warning">{waitlist.length} on waitlist</Pill>}
                <div className="ml-auto flex gap-2">
                    {board.can_manage && open && (
                        <Button variant="neutral" size="sm" disabled={busy} onClick={() => setCountOpen(true)}>
                            Change slot count · max {board.max_slots}
                        </Button>
                    )}
                    {board.can_publish && activity.state === 'locked' && (
                        <Button size="sm" disabled={busy} onClick={() => setConfirmFeed(true)}>
                            Post to Feed
                        </Button>
                    )}
                    {activity.state === 'published' && (
                        <Button to={`/groups/${group.id}/feed?activity=${activity.id}`} variant="neutral" size="sm">
                            View in Feed
                        </Button>
                    )}
                </div>
            </div>
            <p className="text-xs text-muted">
                {activity.type} · {formatSeconds(activity.answer_seconds)} per question · {open ? 'Due' : 'Closed'}{' '}
                {formatEventTime(activity.due_at)} · {submitted} submitted
            </p>
            {activity.questions.length > 0 && (
                <p className="text-sm text-ink">“{activity.questions.join(' · ')}”</p>
            )}
            {actionError && <p className="text-xs text-danger">{actionError}</p>}

            {open && (
                <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                    This activity has {slots.length} slots. You can raise it to {board.max_slots} max (50% of the group’s{' '}
                    {board.member_count} members). Unused slots can be released from {formatEventTime(activity.release_at)}{' '}
                    and the first person on the waitlist gets the slot.
                </p>
            )}

            <div className="grid grid-cols-[1fr_290px] items-start gap-4">
                <div className="space-y-4">
                    <Panel title="Slots">
                        <ul className="mt-3 grid grid-cols-6 gap-2">
                            {slots.map((slot, index) => (
                                <li key={slot.number}>
                                    <button
                                        type="button"
                                        onClick={() => setSelected(index)}
                                        aria-pressed={selected === index}
                                        className={cn(
                                            'w-full rounded-xl border px-2.5 py-2 text-left transition-colors',
                                            selected === index ? 'border-brand bg-brand-soft' : 'border-divider hover:border-line',
                                            !slot.member && 'border-dashed',
                                        )}
                                    >
                                        <span className="block text-[11px] text-muted">#{slot.number}</span>
                                        <span className="block truncate text-xs font-semibold text-ink">{slot.member?.name ?? 'Open'}</span>
                                        <span
                                            className={cn(
                                                'block truncate text-[11px]',
                                                slot.status === 'Submitted' ? 'text-success' : 'text-muted',
                                            )}
                                        >
                                            {slot.status ?? 'Waiting for someone'}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    {selectedSlot && (
                        <SlotBar
                            slot={selectedSlot}
                            nextInLine={nextInLine}
                            canRelease={board.can_manage && open}
                            busy={busy}
                            onRelease={() => run(() => releaseSlot(group.id, activity.id, selectedSlot.number))}
                        />
                    )}
                </div>

                <Panel title={`Waitlist · ${waitlist.length}`}>
                    {waitlist.length > 0 ? (
                        <ol className="mt-3">
                            {waitlist.map((person, index) => (
                                <li key={person.id} className="flex items-center gap-4 border-t border-divider py-3 text-xs">
                                    <span className="w-4 text-muted">{index + 1}</span>
                                    <span className="font-semibold text-ink">{person.name}</span>
                                    <span className="ml-auto text-muted">Joined {formatShortDay(person.joined_at)}</span>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="mt-3 text-xs text-muted">
                            {activity.waitlist_enabled ? 'No one is waiting.' : 'The waitlist is off for this activity.'}
                        </p>
                    )}

                    {nextInLine && board.can_manage && open && (
                        <Button
                            variant="ghostBrand"
                            size="sm"
                            className="mt-1 w-full bg-brand-soft"
                            disabled={!canMoveIn || busy}
                            onClick={() => run(() => promoteFromWaitlist(group.id, activity.id))}
                        >
                            Move {nextInLine.name.split(' ')[0]} into a slot
                        </Button>
                    )}
                </Panel>
            </div>

            <SlotCountModal
                open={countOpen}
                current={slots.length}
                min={Math.max(1, filled)}
                max={board.max_slots}
                onClose={() => setCountOpen(false)}
                onSave={async (count) => {
                    const updated = await resizeSlots(group.id, activity.id, count);
                    setBoard(updated);
                    setSelected(null);
                    setCountOpen(false);
                }}
            />

            <ConfirmDialog
                open={confirmFeed}
                title={`Post ${activity.title} to the Feed?`}
                confirmLabel="Post to Feed"
                variant="primary"
                loading={busy}
                loadingText="Posting…"
                onConfirm={publish}
                onCancel={() => setConfirmFeed(false)}
            >
                Its {submitted} submissions show in the group’s Feed, where members can clap. Coach feedback stays private.
            </ConfirmDialog>
        </div>
    );
}

/** The selected slot: who holds it and, if they haven't submitted, a way to release it. */
function SlotBar({ slot, nextInLine, canRelease, busy, onRelease }) {
    if (!slot.member) {
        return (
            <Panel>
                <p className="text-sm font-semibold text-ink">#{slot.number} · Open</p>
                <p className="mt-0.5 text-xs text-muted">The next person who joins, or the first on the waitlist, gets it.</p>
            </Panel>
        );
    }

    const releasable = canRelease && slot.status !== 'Submitted';

    return (
        <Panel className="flex items-center justify-between gap-4">
            <div>
                <p className="text-sm font-semibold text-ink">
                    #{slot.number} · {slot.member.name} · {slot.status.toLowerCase()}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                    Joined {formatShortDay(slot.joined_at)}.{' '}
                    {slot.status === 'Submitted'
                        ? 'They already submitted, so the slot stays theirs.'
                        : releasable
                          ? nextInLine
                              ? `Releasing it gives the slot to ${nextInLine.name}.`
                              : 'Releasing it opens the slot.'
                          : ''}
                </p>
            </div>
            {releasable && (
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    className="bg-[#FBE4E2] text-danger! hover:bg-[#F8D3CF]!"
                    onClick={onRelease}
                >
                    Release slot
                </Button>
            )}
        </Panel>
    );
}

/** Pop-up to change how many slots the activity has. Can't go below the slots already taken. */
function SlotCountModal({ open, current, min, max, onClose, onSave }) {
    return (
        <Modal open={open} onClose={onClose} label="Change slot count">
            <SlotCountForm current={current} min={min} max={max} onCancel={onClose} onSave={onSave} />
        </Modal>
    );
}

// Separate component so the input starts from the current count every time the modal opens.
function SlotCountForm({ current, min, max, onCancel, onSave }) {
    const [value, setValue] = useState(String(current));
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState('');
    const count = Number(value);
    const error =
        !Number.isInteger(count) || count < min
            ? `At least ${min}: that many slots are already taken.`
            : count > max
              ? `At most ${max} (50% of the group’s members).`
              : null;

    return (
        <form
            onSubmit={async (event) => {
                event.preventDefault();
                if (error) return;
                setSaving(true);
                setServerError('');
                try {
                    await onSave(count);
                } catch (failure) {
                    setServerError(getFieldErrors(failure).count ?? 'Couldn’t change the slots. Try again.');
                    setSaving(false);
                }
            }}
        >
            <h2 className="pr-8 text-lg leading-tight text-ink">Change slot count</h2>
            <p className="mt-1 text-xs text-muted">
                Between {min} and {max}. New slots open right away and go to the waitlist first; removed slots must be empty.
            </p>

            <label className="mt-4 block">
                <span className="text-xs font-semibold text-ink">Slots</span>
                <input
                    type="number"
                    min={min}
                    max={max}
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    aria-invalid={Boolean(error)}
                    className="mt-2 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand aria-invalid:border-danger"
                />
            </label>
            {(error || serverError) && <p className="mt-1 text-xs text-danger">{error ?? serverError}</p>}

            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" disabled={Boolean(error)} loading={saving} loadingText="Saving…">
                    Save
                </Button>
            </div>
        </form>
    );
}
