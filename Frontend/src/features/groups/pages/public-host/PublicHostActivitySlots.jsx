// FRONTEND ONLY: slot board for one activity in a public group (/groups/:groupId/activities/:activityId/slots).
// Sample data is at the bottom. Changes only live on this screen. No backend calls.
// BACKEND: load the activity, its slots and its waitlist by `activityId`.
// "Release slot", "Move ... into a slot" and "Change slot count" become API calls; reload the board after each one.

import { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Modal from '../../components/Modal';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

// Sub-tabs of one activity. Only Slots is built so far.
const ACTIVITY_TABS = ['Details', 'Slots', 'Submissions'];

/** Who holds each slot, the waitlist, and the Primary Host's slot controls. */
export default function PublicHostActivitySlots() {
    const { groupId, activityId } = useParams();
    const { setPageCrumb } = useOutletContext();
    const activity = SAMPLE_BOARDS[activityId];

    // `slots[i]` is the person in slot #i+1, or null when it's open.
    const [slots, setSlots] = useState(activity?.slots ?? []);
    const [waitlist, setWaitlist] = useState(activity?.waitlist ?? []);
    const [selected, setSelected] = useState(() => firstWithoutAttempt(activity?.slots ?? []));
    const [countOpen, setCountOpen] = useState(false);

    // Breadcrumb: "Activities / Storytelling Night / Slots".
    useEffect(() => {
        setPageCrumb(`Activities / ${activity?.title ?? 'Activity'} / Slots`);
        return () => setPageCrumb(null);
    }, [activity, setPageCrumb]);

    const activitiesPath = `/groups/${groupId}/activities`;

    if (!activity) {
        return (
            <Panel className="py-12 text-center">
                <p className="text-sm font-semibold text-ink">Activity not found</p>
                <Button to={activitiesPath} variant="secondary" size="sm" className="mt-4">
                    Back to activities
                </Button>
            </Panel>
        );
    }

    const filled = slots.filter(Boolean).length;
    const submitted = slots.filter((slot) => slot?.status === 'Submitted').length;
    const isFull = filled === slots.length;
    const nextInLine = waitlist[0];
    const canMoveIn = nextInLine && (!isFull || slots.length < MAX_SLOTS);
    const selectedSlot = selected === null ? null : slots[selected];

    /** Frees a slot. The first person on the waitlist takes it, if there is one. */
    function releaseSlot(index) {
        const person = takeFromWaitlist();
        setSlots((current) => current.map((slot, i) => (i === index ? person : slot)));
    }

    /** Moves the first person on the waitlist into an open slot, or a new slot when every slot is taken. */
    function moveNextIn() {
        const openIndex = slots.indexOf(null);
        const person = takeFromWaitlist();
        setSlots((current) =>
            openIndex === -1 ? [...current, person] : current.map((slot, i) => (i === openIndex ? person : slot)),
        );
        setSelected(openIndex === -1 ? slots.length : openIndex);
    }

    /** Removes the first person from the waitlist and returns them as a slot holder (null if no one waits). */
    function takeFromWaitlist() {
        if (waitlist.length === 0) return null;
        setWaitlist((current) => current.slice(1));
        return { name: waitlist[0].name, status: 'No attempt yet', joined: 'just now' };
    }

    /** Adds open slots, or removes open ones from the end. Taken slots are never removed. */
    function changeSlotCount(count) {
        setSlots((current) => {
            const next = [...current];
            while (next.length < count) next.push(null);
            while (next.length > count) next.splice(next.lastIndexOf(null), 1);
            return next;
        });
        setSelected(null);
        setCountOpen(false);
    }

    return (
        <div className="space-y-4">
            <Link
                to={activitiesPath}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
            >
                <ChevronLeft aria-hidden="true" className="size-3.5" />
                All activities
            </Link>

            <div className="flex items-center gap-3">
                <h2 className="text-xl leading-tight text-ink">{activity.title}</h2>
                <Pill tone={isFull ? 'danger' : 'success'}>
                    {filled} of {slots.length} slots
                </Pill>
                {waitlist.length > 0 && <Pill tone="warning">{waitlist.length} on waitlist</Pill>}
                <Button variant="neutral" size="sm" className="ml-auto" onClick={() => setCountOpen(true)}>
                    Change slot count · max {MAX_SLOTS}
                </Button>
            </div>
            <p className="text-xs text-muted">{activity.summary}</p>

            <div role="tablist" aria-label="Activity sections" className="inline-flex gap-1 rounded-xl bg-divider/70 p-1">
                {ACTIVITY_TABS.map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={tab === 'Slots'}
                        // FRONTEND ONLY: Details and Submissions aren't built yet.
                        disabled={tab !== 'Slots'}
                        title={tab !== 'Slots' ? 'Coming soon' : undefined}
                        className={cn(
                            'h-8 rounded-lg px-3 text-xs font-semibold',
                            tab === 'Slots' ? 'bg-white text-ink shadow-sm' : 'text-muted disabled:cursor-not-allowed',
                        )}
                    >
                        {tab}
                        {tab === 'Slots' && ` · ${filled}/${slots.length}`}
                        {tab === 'Submissions' && ` · ${submitted}`}
                    </button>
                ))}
            </div>

            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                This activity has {slots.length} slots. You can raise it to {MAX_SLOTS} max (50% of the group's{' '}
                {GROUP_MEMBERS} members). Unused slots release automatically on {activity.releaseAt} and the first
                person on the waitlist gets the slot.
            </p>

            <div className="grid grid-cols-[1fr_290px] items-start gap-4">
                <div className="space-y-4">
                    <Panel title="Slots">
                        <ul className="mt-3 grid grid-cols-6 gap-2">
                            {slots.map((slot, index) => (
                                <li key={index}>
                                    <button
                                        type="button"
                                        onClick={() => setSelected(index)}
                                        aria-pressed={selected === index}
                                        className={cn(
                                            'w-full rounded-xl border px-2.5 py-2 text-left transition-colors',
                                            selected === index
                                                ? 'border-brand bg-brand-soft'
                                                : 'border-divider hover:border-line',
                                            !slot && 'border-dashed',
                                        )}
                                    >
                                        <span className="block text-[11px] text-muted">#{index + 1}</span>
                                        <span className="block truncate text-xs font-semibold text-ink">
                                            {slot?.name ?? 'Open'}
                                        </span>
                                        <span className="block truncate text-[11px] text-muted">
                                            {slot?.status ?? 'Waiting for someone'}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    {selected !== null && (
                        <SlotBar
                            number={selected + 1}
                            slot={selectedSlot}
                            nextInLine={nextInLine}
                            onRelease={() => releaseSlot(selected)}
                        />
                    )}
                </div>

                <Panel title={`Waitlist · ${waitlist.length}`}>
                    {waitlist.length > 0 ? (
                        <ol className="mt-3">
                            {waitlist.map((person, index) => (
                                <li
                                    key={person.name}
                                    className="flex items-center gap-4 border-t border-divider py-3 text-xs"
                                >
                                    <span className="w-4 text-muted">{index + 1}</span>
                                    <span className="font-semibold text-ink">{person.name}</span>
                                    <span className="ml-auto text-muted">Joined {person.joined}</span>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="mt-3 text-xs text-muted">No one is waiting.</p>
                    )}

                    {nextInLine && (
                        <Button
                            variant="ghostBrand"
                            size="sm"
                            className="mt-1 w-full bg-brand-soft"
                            disabled={!canMoveIn}
                            onClick={moveNextIn}
                        >
                            Move {firstName(nextInLine.name)} into a slot
                        </Button>
                    )}
                </Panel>
            </div>

            <SlotCountModal
                open={countOpen}
                current={slots.length}
                min={Math.max(1, filled)}
                onClose={() => setCountOpen(false)}
                onSave={changeSlotCount}
            />
        </div>
    );
}

/** The selected slot: who holds it and, if they haven't submitted, a way to release it. */
function SlotBar({ number, slot, nextInLine, onRelease }) {
    if (!slot) {
        return (
            <Panel>
                <p className="text-sm font-semibold text-ink">#{number} · Open</p>
                <p className="mt-0.5 text-xs text-muted">The next person who joins, or the first on the waitlist, gets it.</p>
            </Panel>
        );
    }

    const canRelease = slot.status !== 'Submitted';

    return (
        <Panel className="flex items-center justify-between gap-4">
            <div>
                <p className="text-sm font-semibold text-ink">
                    #{number} · {slot.name} · {slot.status.toLowerCase()}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                    Joined {slot.joined}.{' '}
                    {canRelease
                        ? nextInLine
                            ? `Removing them gives the slot to ${nextInLine.name}.`
                            : 'Removing them opens the slot.'
                        : 'They already submitted, so the slot stays theirs.'}
                </p>
            </div>
            {canRelease && (
                <Button
                    variant="ghost"
                    size="sm"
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
function SlotCountModal({ open, current, min, onClose, onSave }) {
    return (
        <Modal open={open} onClose={onClose} label="Change slot count">
            <SlotCountForm current={current} min={min} onCancel={onClose} onSave={onSave} />
        </Modal>
    );
}

// Separate component so the input starts from the current count every time the modal opens.
function SlotCountForm({ current, min, onCancel, onSave }) {
    const [value, setValue] = useState(String(current));
    const count = Number(value);
    const error =
        !Number.isInteger(count) || count < min
            ? `At least ${min}: that many slots are already taken.`
            : count > MAX_SLOTS
              ? `At most ${MAX_SLOTS} (50% of the group's members).`
              : null;

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                if (!error) onSave(count);
            }}
        >
            <h2 className="pr-8 text-lg leading-tight text-ink">Change slot count</h2>
            <p className="mt-1 text-xs text-muted">
                Between {min} and {MAX_SLOTS}. New slots open right away; removed slots must be empty.
            </p>

            <label className="mt-4 block">
                <span className="text-xs font-semibold text-ink">Slots</span>
                <input
                    type="number"
                    min={min}
                    max={MAX_SLOTS}
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    aria-invalid={Boolean(error)}
                    className="mt-2 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand aria-invalid:border-danger"
                />
            </label>
            {error && <p className="mt-1 text-xs text-danger">{error}</p>}

            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" disabled={Boolean(error)}>
                    Save
                </Button>
            </div>
        </form>
    );
}

/** Index of the first slot whose holder hasn't recorded yet (the one the Host most likely wants), or null. */
function firstWithoutAttempt(slots) {
    const index = slots.findIndex((slot) => slot?.status === 'No attempt yet');
    return index === -1 ? null : index;
}

function firstName(name) {
    return name.split(' ')[0];
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page, keyed by activity id. Replace with the backend later.
// `slots[i]` is `{ name, status, joined }` or null for an open slot.
// ---------------------------------------------------------------------------

const GROUP_MEMBERS = 248;
const MAX_SLOTS = Math.floor(GROUP_MEMBERS / 2);

const SAMPLE_BOARDS = {
    'storytelling-night': {
        title: 'Storytelling Night',
        summary: 'Question · 1 prompt · 5:00 · Due Thu, Oct 30 · 11:59 PM',
        releaseAt: 'Thu, Oct 29 · 11:59 PM',
        slots: [
            { name: 'Lisa Gonzales', status: 'Submitted', joined: 'Oct 20' },
            { name: 'Mark Lim', status: 'Submitted', joined: 'Oct 20' },
            { name: 'Gab Alonzo', status: 'Submitted', joined: 'Oct 20' },
            { name: 'Rhea Santos', status: 'Submitted', joined: 'Oct 20' },
            { name: 'Ivan Cruz', status: 'Submitted', joined: 'Oct 20' },
            { name: 'Tess Navarro', status: 'Submitted', joined: 'Oct 21' },
            { name: 'Jane Cruz', status: 'Submitted', joined: 'Oct 21' },
            { name: 'Dan Lopez', status: 'Submitted', joined: 'Oct 21' },
            { name: 'Carlo Uy', status: 'Draft', joined: 'Oct 21' },
            { name: 'Mae Torres', status: 'Submitted', joined: 'Oct 21' },
            { name: 'Rey Bautista', status: 'No attempt yet', joined: 'Oct 21' },
            { name: 'Joan Lim', status: 'Submitted', joined: 'Oct 22' },
        ],
        waitlist: [
            { name: 'Carla Diaz', joined: 'Oct 27' },
            { name: 'Ben Uy', joined: 'Oct 27' },
            { name: 'Joy Reyes', joined: 'Oct 28' },
        ],
    },
    'lightning-talks': {
        title: 'Lightning Talks',
        summary: 'Question · 1 prompt · 2:00 · Due Fri, Nov 6 · 11:59 PM',
        releaseAt: 'Thu, Nov 5 · 11:59 PM',
        slots: [
            { name: 'Paolo Reyes', status: 'Submitted', joined: 'Oct 28' },
            { name: 'Nina Garcia', status: 'Draft', joined: 'Oct 28' },
            { name: 'Lisa Gonzales', status: 'No attempt yet', joined: 'Oct 29' },
            { name: 'Ivan Cruz', status: 'No attempt yet', joined: 'Oct 29' },
            { name: 'Mae Torres', status: 'Submitted', joined: 'Oct 29' },
            { name: 'Arvin Sy', status: 'No attempt yet', joined: 'Oct 30' },
            { name: 'Joan Lim', status: 'Draft', joined: 'Oct 30' },
            { name: 'Dan Lopez', status: 'No attempt yet', joined: 'Oct 30' },
            ...Array(12).fill(null),
        ],
        waitlist: [],
    },
    // Published from the review page: every slot starts open.
    'impromptu-monday': {
        title: 'Impromptu Monday',
        summary: 'Question · 3 questions · 1:00 each · Due Mon, Nov 2 · 11:59 PM',
        releaseAt: 'Sun, Nov 1 · 11:59 PM',
        slots: Array(12).fill(null),
        waitlist: [],
    },
};