// FRONTEND ONLY: no backend yet (every change calls rehearsal.api.js, which answers from sample data for now).
// Lobby (/rehearsal/:sessionId/lobby): the host assigns parts, invites people, lets guests in and
// starts the rehearsal. #parts and #invite in the address scroll to those boxes.

import { useCallback, useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import Pill from '../../groups/components/Pill';
import { formatWhen } from '../../home/dates';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import LobbyMembers from '../components/LobbyMembers';
import { InvitePanel, LobbySettings, WaitingRoom } from '../components/LobbySidePanels';
import SectionsPanel from '../components/SectionsPanel';
import SetupSteps from '../components/SetupSteps';
import {
    admitGuest,
    assignPart,
    autoAssignParts,
    declineGuest,
    getLobby,
    inviteByEmail,
    newLobbyCode,
    remindMember,
    reorderParts,
    updateLobbySettings,
} from '../rehearsal.api';
import { micTestUrl } from '../sessionText';
import useCopy from '../useCopy';

export default function RehearsalLobby() {
    const { sessionId } = useParams();
    const { hash } = useLocation();
    const load = useCallback(() => getLobby(sessionId), [sessionId]);
    const { data: lobby, setData, loading, error, reload } = useLoad(load);
    const [busy, setBusy] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [copied, copy] = useCopy();

    // Scroll to #parts or #invite once the lobby is on screen.
    const ready = Boolean(lobby);
    useEffect(() => {
        if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
    }, [ready, hash]);

    /** Runs one lobby change and shows the lobby the API answers with. */
    async function save(request) {
        setBusy(true);
        setSaveFailed(false);
        try {
            setData(await request());
        } catch {
            setSaveFailed(true);
        } finally {
            setBusy(false);
        }
    }

    const inviteLink = lobby ? `${window.location.origin}/rehearsal/join?code=${lobby.lobby_code}` : '';

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Lobby · Khameo</title>

            <LoadState loading={loading} error={error} onRetry={reload}>
                {lobby && (
                    <>
                        <header className="flex items-start justify-between gap-4">
                            <div>
                                <h1 className="text-[32px] leading-tight text-ink">Lobby</h1>
                                <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                                    {lobby.title} · Lobby {lobby.lobby_code} · {formatWhen(lobby.starts_at)}
                                    <Pill tone={lobby.lobby_status === 'open' ? 'success' : 'neutral'}>
                                        {lobby.lobby_status === 'open' ? 'Lobby open' : 'Scheduled'}
                                    </Pill>
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="secondary" size="sm" onClick={() => copy(inviteLink)}>
                                    {copied ? 'Link copied' : 'Copy invite link'}
                                </Button>
                                <Button to={micTestUrl(lobby.id)} size="sm">
                                    Start rehearsal
                                </Button>
                            </div>
                        </header>

                        <div className="mt-5">
                            <SetupSteps current={5} />
                        </div>

                        {saveFailed && (
                            <Alert variant="error" className="mt-4">
                                That change didn’t save. Try again.
                            </Alert>
                        )}

                        <div className="mt-5 grid grid-cols-[1fr_400px] items-start gap-4">
                            <div className="space-y-4">
                                <div id="parts" className="scroll-mt-6">
                                    <SectionsPanel
                                        lobby={lobby}
                                        busy={busy}
                                        onAssign={(partId, memberId) =>
                                            save(() => assignPart(lobby.id, partId, memberId))
                                        }
                                        onAutoAssign={() => save(() => autoAssignParts(lobby.id))}
                                        onReorder={(partIds) => save(() => reorderParts(lobby.id, partIds))}
                                    />
                                </div>
                                <LobbyMembers lobby={lobby} onRemind={(member) => remindMember(lobby.id, member.id)} />
                            </div>

                            <aside className="space-y-4">
                                <InvitePanel
                                    lobby={lobby}
                                    inviteLink={inviteLink}
                                    busy={busy}
                                    onNewCode={() => save(() => newLobbyCode(lobby.id))}
                                    onInvite={async (email) => setData(await inviteByEmail(lobby.id, email))}
                                />
                                <LobbySettings
                                    settings={lobby.settings}
                                    onChange={(change) => save(() => updateLobbySettings(lobby.id, change))}
                                />
                                <WaitingRoom
                                    waiting={lobby.waiting}
                                    busy={busy}
                                    onAdmit={(guest) => save(() => admitGuest(lobby.id, guest.id))}
                                    onDecline={(guest) => save(() => declineGuest(lobby.id, guest.id))}
                                />
                            </aside>
                        </div>
                    </>
                )}
            </LoadState>
        </section>
    );
}