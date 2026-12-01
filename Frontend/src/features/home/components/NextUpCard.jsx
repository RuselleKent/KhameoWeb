// The big green card at the top of Home: your next live rehearsal.

import Button from '../../../components/ui/Button';
import { formatWhen } from '../dates';

/** `nextUp` comes from getHome(). Shows a quiet empty card when nothing is scheduled. */
export default function NextUpCard({ nextUp }) {
    if (!nextUp) {
        return (
            <section className="rounded-card bg-brand-dark p-7 text-white">
                <p className="text-xs font-semibold tracking-wide text-white/70 uppercase">Next up</p>
                <h2 className="mt-3 text-2xl leading-tight">Nothing scheduled</h2>
                <p className="mt-2 text-sm text-white/70">Start a solo practice, or set up a live rehearsal.</p>
                <Button to="/practice" variant="accent" size="sm" className="mt-5">
                    Start practice
                </Button>
            </section>
        );
    }

    const role = nextUp.is_host ? 'You are the host' : 'You are a speaker';

    return (
        <section className="relative overflow-hidden rounded-card bg-brand-dark p-7 text-white">
            <Rings />
            <p className="relative text-xs font-semibold tracking-wide text-white/70 uppercase">
                Next up · {formatWhen(nextUp.starts_at)}
            </p>
            <h2 className="relative mt-3 max-w-[420px] text-[32px] leading-tight">{nextUp.title}</h2>
            <p className="relative mt-3 text-sm text-white/80">
                Your lobby {nextUp.lobby_code} · {role} · {nextUp.parts_assigned} of {nextUp.parts_total} parts assigned
            </p>
            {/* FRONTEND ONLY: the live rehearsal screens aren't built yet; both open Real Time Rehearsal. */}
            <div className="relative mt-5 flex gap-2">
                <Button to="/rehearsal" variant="accent" size="sm">
                    Join lobby
                </Button>
                {nextUp.is_host && (
                    <Button to="/rehearsal" variant="neutral" size="sm">
                        Assign parts
                    </Button>
                )}
            </div>
        </section>
    );
}

/** Decorative circles on the right of the card. */
function Rings() {
    return (
        <svg aria-hidden="true" viewBox="0 0 240 240" className="absolute -top-6 -right-10 size-[300px] text-white/15">
            {[40, 70, 100, 118].map((radius) => (
                <circle key={radius} cx="120" cy="120" r={radius} fill="none" stroke="currentColor" strokeWidth="1.5" />
            ))}
        </svg>
    );
}