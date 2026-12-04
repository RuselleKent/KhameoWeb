// FRONTEND ONLY: no backend yet (the session summary comes from getRehearsal in setup.api.js; the mic
// test runs only in the browser and nothing is uploaded).
// Test your microphone (/rehearsal/:sessionId/start), opened by "Start now" on the setup review.
// The recording screen isn't built yet: "Start recording" opens a placeholder (/rehearsal/:sessionId/live).

import { useCallback, useEffect, useState } from 'react';
import { Check, CircleCheck, Mic, Play, Repeat, ShieldCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import useMicrophone from '../useMicrophone';
import { getRehearsal } from './setup.api';
import { clearDraft, stepUrl } from './setupDraft';
import SetupFooter from './SetupFooter';
import useTestClip from './useTestClip';

const TIPS = [
    'Find a quiet space with minimal background noise.',
    'Keep your microphone a comfortable distance away.',
    'Take a breath. You can pause at any time.',
];

export default function MicCheckPage() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const load = useCallback(() => getRehearsal(sessionId), [sessionId]);
    const { data: session, loading, error, reload } = useLoad(load);
    // Bumping this asks for the microphone again and records a new test clip.
    const [attempt, setAttempt] = useState(0);
    const [heard, setHeard] = useState(false);

    function startRecording() {
        clearDraft();
        navigate(`/rehearsal/${sessionId}/live`);
    }

    return (
        <section className="flex min-h-[calc(100dvh-4rem)] flex-col">
            <title>Test your microphone · Khameo</title>
            <h1 className="text-[32px] leading-tight text-ink">Test your microphone</h1>
            <p className="mt-1 text-xs text-muted">Live Rehearsal · Before you begin</p>

            <ol className="mt-4 flex gap-2 text-xs font-semibold">
                <li className="flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1.5 text-brand">
                    <Check aria-hidden="true" className="size-3.5" />
                    Setup complete
                </li>
                <li aria-current="step" className="rounded-full bg-brand-dark px-3 py-1.5 text-white">
                    2 Microphone test
                </li>
                <li className="rounded-full bg-brand-soft px-3 py-1.5 text-brand">3 Practice</li>
            </ol>

            <div className="mt-5 flex-1">
                <LoadState loading={loading} error={error} onRetry={reload}>
                    {session && (
                        <div className="grid grid-cols-[1fr_340px] items-start gap-4">
                            <VoiceCheck
                                key={attempt}
                                onRepeat={() => setAttempt((count) => count + 1)}
                                onHeard={setHeard}
                            />
                            <aside className="space-y-4">
                                <SessionSummary session={session} />
                                <Panel title="Before you start">
                                    <ul className="mt-3 space-y-2.5">
                                        {TIPS.map((tip) => (
                                            <li key={tip} className="flex gap-2 text-xs text-ink">
                                                <Check aria-hidden="true" className="size-4 shrink-0 text-brand" />
                                                {tip}
                                            </li>
                                        ))}
                                    </ul>
                                </Panel>
                            </aside>
                        </div>
                    )}
                </LoadState>
            </div>

            <SetupFooter back={stepUrl(4)} backLabel="Back to review" hint={readyHint(session, heard)}>
                <Button size="sm" disabled={!session || !heard} onClick={startRecording}>
                    Start recording
                </Button>
            </SetupFooter>
        </section>
    );
}

/**
 * Mic picker, live level, the test clip, and Play / Repeat. Tells the page once your voice is heard, and which
 * microphone is picked ('' = the default). Solo Practice's microphone test uses it too.
 */
export function VoiceCheck({ onRepeat, onHeard, onDevice, initialDeviceId = '' }) {
    const [deviceId, setDeviceId] = useState(initialDeviceId);
    const mic = useMicrophone(deviceId);
    const clip = useTestClip(mic.stream);
    const granted = mic.permission === 'granted';

    // Tell the page whether your voice has been heard (it turns "Start recording" on).
    useEffect(() => {
        onHeard(mic.levelGood);
    }, [mic.levelGood, onHeard]);

    // Tell the page which microphone is picked ('' = the default), so the recording uses the same one.
    useEffect(() => {
        onDevice?.(deviceId);
    }, [deviceId, onDevice]);
    
    return (
        <Panel
            title="Let’s make sure we can hear you"
            action={
                <Pill tone={granted ? 'success' : 'warning'}>
                    {granted ? 'Microphone connected' : 'No microphone yet'}
                </Pill>
            }
        >
            {mic.permission === 'denied' && (
                <Alert
                    variant="error"
                    title="Microphone blocked"
                    className="mt-4"
                    actions={
                        <Button variant="secondary" size="sm" onClick={onRepeat}>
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
                <span className="text-sm font-semibold text-ink">Microphone</span>
                <span className="mt-1.5 flex h-12 items-center gap-3 rounded-xl border border-line bg-white px-4">
                    <Mic aria-hidden="true" className="size-4 shrink-0 text-ink" />
                    <select
                        value={deviceId}
                        onChange={(event) => setDeviceId(event.target.value)}
                        disabled={!granted}
                        className="h-full flex-1 bg-transparent text-xs text-ink outline-none"
                    >
                        <option value="">Default{mic.devices[0] ? ` · ${mic.devices[0].label}` : ''}</option>
                        {mic.devices
                            .filter((device) => device.deviceId && device.deviceId !== 'default')
                            .map((device) => (
                                <option key={device.deviceId} value={device.deviceId}>
                                    {device.label}
                                </option>
                            ))}
                    </select>
                </span>
            </label>

            <div className="mt-4 rounded-xl bg-canvas px-6 py-6 text-center">
                <span className="mx-auto grid size-10 place-items-center rounded-full bg-brand-soft text-brand">
                    <Mic aria-hidden="true" className="size-5" />
                </span>
                <p className="mt-3 text-xs text-muted">Speak naturally. Try reading this sentence aloud:</p>
                <p className="mt-1 font-display text-xl text-ink">“I’m ready to present with confidence.”</p>
                <Wave levels={mic.levels} />
                {mic.levelGood ? (
                    <p className="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-success">
                        <CircleCheck aria-hidden="true" className="size-4" />
                        Your voice is coming through clearly
                    </p>
                ) : (
                    <p className="mt-4 text-xs font-semibold text-muted">Listening…</p>
                )}
                <p className="mt-1 text-[11px] text-muted">
                    {mic.levelGood
                        ? `Good input level${mic.noiseLow ? '' : ' · it’s a bit noisy around you'} · Keep this distance from your microphone.`
                        : 'Read the sentence above out loud.'}
                </p>
            </div>

            <div className="mt-4 flex items-center gap-3">
                <Button
                    variant="secondary"
                    size="sm"
                    disabled={clip.status !== 'ready'}
                    onClick={() => new Audio(clip.url).play()}
                >
                    <Play aria-hidden="true" className="size-4" />
                    Play test audio
                </Button>
                <Button variant="secondary" size="sm" onClick={onRepeat}>
                    <Repeat aria-hidden="true" className="size-4" />
                    Repeat test
                </Button>
                <div className="text-xs">
                    <p className="font-semibold text-ink">{clipLabel(clip)}</p>
                    <p className="text-[11px] text-muted">Listen back to check that your voice sounds clear.</p>
                </div>
            </div>

            <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted">
                <ShieldCheck aria-hidden="true" className="size-3.5" />
                This test won’t be included in your session. Recording starts only when you’re ready.
            </p>
        </Panel>
    );
}

/** Bars that follow the voice; louder bars are darker. */
function Wave({ levels }) {
    return (
        <div
            role="meter"
            aria-label="Microphone level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(levels[levels.length - 1] * 100)}
            className="mx-auto mt-5 flex h-24 max-w-[520px] items-center justify-center gap-1.5"
        >
            {levels.map((level, index) => (
                <span
                    key={index}
                    className={cn(
                        'w-2 rounded-full transition-[height] duration-75',
                        level > 0.12 ? 'bg-brand' : 'bg-brand-soft',
                    )}
                    style={{ height: `${Math.max(14, level * 100)}%` }}
                />
            ))}
        </div>
    );
}

function SessionSummary({ session }) {
    const rows = [
        ['Time limit', `${session.time_limit} min`],
        ['Target audience', session.audience],
        ['Delivery', session.delivery],
        ['Material', session.material],
    ];

    return (
        <Panel title="Your rehearsal">
            <p className="mt-3 text-sm font-semibold text-ink">{session.title}</p>
            <dl className="mt-2 divide-y divide-divider border-t border-divider">
                {rows.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 py-2.5 text-xs">
                        <dt className="shrink-0 text-muted">{label}</dt>
                        <dd className="text-right font-semibold text-ink">{value}</dd>
                    </div>
                ))}
            </dl>
        </Panel>
    );
}

function clipLabel(clip) {
    if (clip.status === 'ready') return `Test captured · 0:${String(clip.seconds).padStart(2, '0')}`;
    if (clip.status === 'recording') return 'Capturing a short test…';
    if (clip.status === 'unsupported') return 'Playback isn’t supported in this browser';
    return 'Waiting for your microphone';
}

function readyHint(session, heard) {
    if (!session) return '';
    if (!heard) return 'Read the sentence out loud to finish the check.';
    return `All set? Your ${session.time_limit}-minute rehearsal is ready.`;
}