// FRONTEND ONLY: no backend calls. The recording room's pop-ups (one design for all three modes):
// paused (1, 2 or 3 of 3 used), resume confirm, the 3-2-1 countdown, finish confirm, the final slide, and the
// "no pauses left" notice. The page decides which one is open; these only show it.

import { useEffect, useId, useRef } from 'react';
import { CircleAlert, Square } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import { formatClock, MAX_PAUSES, PAUSE_LIMIT_MS } from './roomSteps';

const PAUSE_TEXT = {
    1: 'Take a moment to catch your breath. You have 2 pauses remaining for this session.',
    2: 'Take a break. You have 1 pause remaining after this.',
    3: 'This is your final allowed pause for this session.',
};

/** A centred pop-up on a dark backdrop. Esc does what `onEscape` says (nothing when it's left out). */
function RoomModal({ open, labelledBy, onEscape, className, children }) {
    const ref = useRef(null);

    useEffect(() => {
        const dialog = ref.current;
        if (open && !dialog.open) dialog.showModal();
        else if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            aria-labelledby={labelledBy}
            onCancel={(event) => {
                event.preventDefault();
                onEscape?.();
            }}
            className={cn(
                'm-auto w-[calc(100%-32px)] max-w-[560px] rounded-card bg-white px-8 py-8 text-center text-ink shadow-xl backdrop:bg-ink/50',
                className,
            )}
        >
            {open && children}
        </dialog>
    );
}

function StopBadge() {
    return (
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-dark text-white">
            <Square aria-hidden="true" className="size-4 fill-current" />
        </span>
    );
}

/** The pause timer: green, red in its last 30 seconds. */
function PauseTimer({ pausedMs }) {
    const late = PAUSE_LIMIT_MS - pausedMs <= 30_000;
    return (
        <>
            <p
                role="timer"
                className={cn('mt-5 font-display text-2xl tabular-nums', late ? 'text-danger-line' : 'text-success')}
            >
                {formatClock(pausedMs)} / {formatClock(PAUSE_LIMIT_MS)}
            </p>
            <p className="mt-1 text-xs text-muted">
                Your session continues by itself when the timer reaches {formatClock(PAUSE_LIMIT_MS)}.
            </p>
        </>
    );
}

/** Paused: `used` pauses of 3 (this one included), `pausedMs` so far. Esc resumes. */
export function PauseModal({ open, used, pausedMs, onResume, onFinish }) {
    const id = useId();
    return (
        <RoomModal open={open} labelledBy={id} onEscape={onResume}>
            <StopBadge />
            <h2 id={id} className="mt-4 text-xl">
                Rehearsal paused ({used} of {MAX_PAUSES} pauses used)
            </h2>
            <p className="mx-auto mt-2 max-w-[400px] text-sm font-semibold text-ink">{PAUSE_TEXT[used]}</p>
            <PauseTimer pausedMs={pausedMs} />
            <div className="mt-6 grid grid-cols-2 gap-3">
                <Button onClick={onResume}>Resume rehearsal</Button>
                <Button variant="neutral" onClick={onFinish}>
                    Finish session early
                </Button>
            </div>
        </RoomModal>
    );
}

/** "Resume rehearsal now?" before the countdown. Esc keeps it paused. */
export function ResumeConfirm({ open, pausedMs, onKeepPaused, onResume }) {
    const id = useId();
    return (
        <RoomModal open={open} labelledBy={id} onEscape={onKeepPaused}>
            <StopBadge />
            <h2 id={id} className="mt-4 text-xl">
                Resume rehearsal now?
            </h2>
            <p className="mx-auto mt-2 max-w-[420px] text-sm font-semibold text-ink">
                You still have {formatClock(PAUSE_LIMIT_MS - pausedMs)} remaining on your pause timer. Resuming now will
                unpause your speech recording immediately.
            </p>
            <PauseTimer pausedMs={pausedMs} />
            <div className="mt-6 grid grid-cols-2 gap-3">
                <Button onClick={onKeepPaused}>Keep paused</Button>
                <Button variant="neutral" onClick={onResume}>
                    Yes, resume recording
                </Button>
            </div>
        </RoomModal>
    );
}

/** The 3-2-1 card. `count` is the number shown; the page counts down. */
export function CountdownCard({ open, label, count }) {
    const id = useId();
    return (
        <RoomModal open={open} labelledBy={id} className="max-w-[200px] px-6 py-10">
            <p id={id} className="text-sm font-semibold text-ink">
                {label}
            </p>
            <p className="mt-3 font-display text-5xl text-ink tabular-nums" aria-live="assertive">
                {count}
            </p>
        </RoomModal>
    );
}

/** "Finish rehearsal now?" Esc continues. */
export function FinishConfirm({ open, elapsedMs, estimateMs, onContinue, onFinish }) {
    const id = useId();
    return (
        <RoomModal open={open} labelledBy={id} onEscape={onContinue}>
            <StopBadge />
            <h2 id={id} className="mt-4 text-xl">
                Finish rehearsal now?
            </h2>
            <p className="mx-auto mt-2 max-w-[440px] text-sm font-semibold text-ink">
                You have completed {formatClock(elapsedMs)} of your {formatClock(estimateMs)} rehearsal. Ending now will
                generate your score breakdown and feedback based on the recorded audio so far.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
                <Button variant="neutral" onClick={onContinue}>
                    Continue rehearsal
                </Button>
                <Button onClick={onFinish}>Yes, finish &amp; view score</Button>
            </div>
        </RoomModal>
    );
}

/** After Next on the last slide (or section, or question). Esc goes back to review it. */
export function FinalStep({ open, title, detail, reviewLabel, onComplete, onReview }) {
    const id = useId();
    return (
        <RoomModal open={open} labelledBy={id} onEscape={onReview}>
            <h2 id={id} className="text-xl">
                {title}
            </h2>
            <p className="mt-2 text-sm font-semibold text-ink">{detail}</p>
            <div className="mt-6 flex flex-col gap-3">
                <Button onClick={onComplete}>Complete &amp; view score breakdown</Button>
                <Button variant="neutral" onClick={onReview}>
                    {reviewLabel}
                </Button>
            </div>
        </RoomModal>
    );
}

/** Shown for a few seconds after pressing Pause with none left. */
export function NoPausesLeft({ shown }) {
    if (!shown) return null;
    return (
        <div
            role="alert"
            className="fixed bottom-28 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-card border-2 border-danger-line bg-white px-5 py-4 shadow-lg"
        >
            <span className="grid size-10 place-items-center rounded-full bg-danger-line text-white">
                <CircleAlert aria-hidden="true" className="size-6" />
            </span>
            <p className="text-[15px] font-semibold text-ink">You have used all {MAX_PAUSES} allowed pauses.</p>
        </div>
    );
}