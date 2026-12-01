// FRONTEND ONLY: no backend yet (mic status and "I am ready" go through rehearsal.api.js, sample data for now).
// Mic test (/rehearsal/:sessionId/mic-test): check your microphone in the browser before the rehearsal,
// and see who else is ready. The rehearsal room isn't built yet: "I am ready" opens a placeholder.

import { useEffect, useState } from 'react';
import { Check, Circle, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import { greetingFor } from '../../home/dates';
import { getMicStatus, setMicReady } from '../rehearsal.api';
import { MIC_STATUS } from '../sessionText';
import useMicrophone from '../useMicrophone';

// How often the "Mic status" list refreshes.
const POLL_MS = 5000;

export default function MicTest() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const status = useMicStatus(sessionId);
    const [deviceId, setDeviceId] = useState('');
    // Bumping this asks for the microphone again (after the user changes a browser permission).
    const [attempt, setAttempt] = useState(0);
    const [sending, setSending] = useState(false);
    const [sendFailed, setSendFailed] = useState(false);

    async function ready(deviceLabel) {
        setSending(true);
        setSendFailed(false);
        try {
            await setMicReady(sessionId, deviceLabel);
            navigate(`/rehearsal/${sessionId}/live`);
        } catch {
            setSendFailed(true);
            setSending(false);
        }
    }

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Mic test · Khameo</title>
            <h1 className="text-[32px] leading-tight text-ink">Mic test</h1>
            <p className="mt-1 text-xs text-muted">{status.data ? `${status.data.title} · Before we start` : ' '}</p>

            <div className="mt-5 grid grid-cols-[1fr_300px] items-start gap-4">
                <MicCheck
                    key={`${deviceId}-${attempt}`}
                    deviceId={deviceId}
                    onDevice={setDeviceId}
                    onRetry={() => setAttempt((count) => count + 1)}
                    onReady={ready}
                    sending={sending}
                    sendFailed={sendFailed}
                />
                <MicStatusList status={status} />
            </div>
        </section>
    );
}

/** The microphone picker, live level, checks and "I am ready". */
function MicCheck({ deviceId, onDevice, onRetry, onReady, sending, sendFailed }) {
    const mic = useMicrophone(deviceId);
    const granted = mic.permission === 'granted';
    const deviceLabel = mic.devices.find((device) => device.deviceId === deviceId)?.label ?? mic.devices[0]?.label;

    const checks = [
        {
            label: 'Microphone permission granted',
            state: granted ? 'done' : mic.permission === 'asking' ? 'waiting' : 'failed',
        },
        { label: 'Input level is good', state: mic.levelGood ? 'done' : 'waiting' },
        { label: 'Background noise is low', state: mic.noiseLow ? 'done' : 'waiting' },
    ];

    return (
        <Panel title="Check your microphone">
            {mic.permission === 'denied' && (
                <Alert
                    variant="error"
                    title="Microphone blocked"
                    className="mt-4"
                    actions={
                        <Button variant="secondary" size="sm" onClick={onRetry}>
                            Try again
                        </Button>
                    }
                >
                    Allow microphone access for this site in your browser’s address bar, then try again.
                </Alert>
            )}
            {mic.permission === 'unsupported' && (
                <Alert variant="error" title="This browser can’t use a microphone" className="mt-4">
                    Open Khameo in a recent version of Chrome, Edge, Firefox or Safari.
                </Alert>
            )}

            <label className="mt-4 block">
                <span className="text-xs text-muted">Microphone</span>
                <select
                    value={deviceId}
                    onChange={(event) => onDevice(event.target.value)}
                    disabled={!granted}
                    className="mt-1 h-10 w-full rounded-xl border border-field bg-white px-3 text-sm text-ink"
                >
                    <option value="">Default microphone</option>
                    {mic.devices
                        .filter((device) => device.deviceId && device.deviceId !== 'default')
                        .map((device) => (
                            <option key={device.deviceId} value={device.deviceId}>
                                {device.label}
                            </option>
                        ))}
                </select>
            </label>

            <p className="mt-4 text-xs text-ink">Say: “{greetingFor(new Date())}, panel. I am ready to begin.”</p>
            <LevelMeter levels={mic.levels} />

            <ul className="mt-4 space-y-2">
                {checks.map((check) => (
                    <li key={check.label} className="flex items-center gap-2 text-xs text-ink">
                        <CheckIcon state={check.state} />
                        {check.label}
                    </li>
                ))}
            </ul>

            {sendFailed && (
                <Alert variant="error" className="mt-4">
                    Couldn’t tell the host you’re ready. Try again.
                </Alert>
            )}

            <Button
                size="sm"
                className="mt-5"
                disabled={!granted || !mic.levelGood}
                loading={sending}
                loadingText="Joining…"
                onClick={() => onReady(deviceLabel)}
            >
                I am ready
            </Button>
            {granted && !mic.levelGood && (
                <p className="mt-2 text-[11px] text-muted">Read the line above out loud to finish the check.</p>
            )}
        </Panel>
    );
}

/** Bars that follow the microphone level, mirrored around the middle. */
function LevelMeter({ levels }) {
    return (
        <div
            role="meter"
            aria-label="Microphone level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(levels[levels.length - 1] * 100)}
            className="mt-2 flex h-20 items-center justify-center gap-1 rounded-xl bg-canvas"
        >
            {levels.map((level, index) => (
                <span
                    key={index}
                    className="w-1.5 rounded-full bg-brand transition-[height] duration-75"
                    style={{ height: `${Math.max(6, level * 100)}%` }}
                />
            ))}
        </div>
    );
}

function CheckIcon({ state }) {
    const shared = 'grid size-4 place-items-center rounded-full';
    if (state === 'done') {
        return (
            <span className={cn(shared, 'bg-success-soft text-success')}>
                <Check aria-hidden="true" className="size-3" />
                <span className="sr-only">Done:</span>
            </span>
        );
    }
    if (state === 'failed') {
        return (
            <span className={cn(shared, 'bg-[#FBE4E2] text-danger')}>
                <X aria-hidden="true" className="size-3" />
                <span className="sr-only">Failed:</span>
            </span>
        );
    }
    return (
        <span className={cn(shared, 'text-muted')}>
            <Circle aria-hidden="true" className="size-3.5" />
            <span className="sr-only">Waiting:</span>
        </span>
    );
}

/** Right column: everyone's mic, refreshed every few seconds. */
function MicStatusList({ status }) {
    return (
        <Panel title="Mic status">
            {status.failed && !status.data && <p className="mt-3 text-xs text-danger">Couldn’t load who’s ready.</p>}
            {!status.data && !status.failed && <p className="mt-3 text-xs text-muted">Loading…</p>}
            {status.data && (
                <ul className="mt-2 divide-y divide-divider">
                    {status.data.members.map((member) => (
                        <li key={member.id} className="flex items-center justify-between py-2.5">
                            <span className="text-xs font-semibold text-ink">{member.name}</span>
                            <Pill tone={MIC_STATUS[member.status].tone}>{MIC_STATUS[member.status].label}</Pill>
                        </li>
                    ))}
                </ul>
            )}
            <p className="mt-3 text-[11px] text-muted">Only the assigned speaker’s mic is on during the rehearsal.</p>
        </Panel>
    );
}

/** Loads the mic status now and every POLL_MS. BACKEND: a websocket can replace the polling later. */
function useMicStatus(sessionId) {
    const [status, setStatus] = useState({ data: null, failed: false });

    useEffect(() => {
        let active = true;
        function refresh() {
            getMicStatus(sessionId)
                .then((data) => active && setStatus({ data, failed: false }))
                .catch(() => active && setStatus((current) => ({ ...current, failed: true })));
        }
        refresh();
        const timer = setInterval(refresh, POLL_MS);
        return () => {
            active = false;
            clearInterval(timer);
        };
    }, [sessionId]);

    return status;
}