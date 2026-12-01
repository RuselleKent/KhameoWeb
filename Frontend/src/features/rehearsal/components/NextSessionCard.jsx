// FRONTEND ONLY: no backend yet. The green card at the top of Live Rehearsal: your next session and its parts.

import Button from '../../../components/ui/Button';
import { formatWhen } from '../../home/dates';
import { assignedCount, formatPartTime, joinedMembers, lobbyUrl, partsSummary, totalMinutes } from '../sessionText';
import Avatar, { AvatarStack } from './Avatar';

/** `session` is next_up from getRehearsalHome(). */
export default function NextSessionCard({ session }) {
    const joined = joinedMembers(session.members);
    const lobbyLine = session.lobby_status === 'open' ? 'Lobby is open' : 'Lobby opens 15 minutes before';
    const allAssigned = assignedCount(session.parts) === session.parts.length;

    return (
        <section className="rounded-card bg-brand-dark p-6 text-white">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-xs text-white/70">
                        Starting soon · {formatWhen(session.starts_at)} · {lobbyLine}
                    </p>
                    <h2 className="mt-1 text-[28px] leading-tight">{session.title}</h2>
                    <p className="mt-1 text-sm text-white/80">
                        Your lobby {session.lobby_code} · {session.is_host ? 'You are the host' : 'You are a speaker'} ·{' '}
                        {totalMinutes(session.parts)} min
                    </p>
                </div>
                <div className="text-right">
                    <AvatarStack people={joined} />
                    <p className="mt-1 text-xs text-white/70">
                        {joined.length} of {session.members.length} joined
                    </p>
                </div>
            </div>

            <ol className="mt-5 grid grid-cols-5 gap-2">
                {session.parts.map((part, index) => (
                    <li key={part.id} className="rounded-xl border border-white/20 p-3">
                        <p className="text-[11px] text-white/70">
                            Part {index + 1} · {formatPartTime(part.seconds)}
                        </p>
                        <p className="mt-0.5 truncate text-sm font-semibold">{part.title}</p>
                        <div className="mt-2 h-7">
                            {part.speaker ? (
                                <span className="flex items-center gap-1.5">
                                    <Avatar person={part.speaker} className="size-7 text-[10px]" />
                                    <span className="truncate text-xs text-white/80">{part.speaker.name}</span>
                                </span>
                            ) : (
                                <span className="text-xs font-semibold text-accent">Unassigned</span>
                            )}
                        </div>
                    </li>
                ))}
            </ol>

            <div className="mt-5 flex items-center gap-3">
                <Button to={lobbyUrl(session.id)} variant="accent" size="sm">
                    Open lobby
                </Button>
                {session.is_host && (
                    <Button
                        to={lobbyUrl(session.id, 'parts')}
                        size="sm"
                        className="border border-white/60 bg-transparent text-white hover:bg-white/10"
                    >
                        Assign parts
                    </Button>
                )}
                <p className="text-xs text-white/70">
                    {partsSummary(session.parts)}
                    {allAssigned ? '' : ' Other members join as listeners.'}
                </p>
            </div>
        </section>
    );
}