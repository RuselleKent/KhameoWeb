// FRONTEND ONLY: no backend. The microphone test used before Real Time Rehearsal and Solo Practice:
// allow the microphone, pick one, read a short passage with a read-along guide, then see a measured verdict
// (speech heard, voice level, background noise) and play the clip back. Nothing is uploaded or saved.

import { useEffect } from 'react';
import {
    AudioLines,
    CircleAlert,
    CircleCheck,
    Mic,
    Play,
    Repeat,
    ShieldCheck,
    Square,
    TriangleAlert,
} from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Panel from '../groups/components/Panel';
import Pill from '../groups/components/Pill';
import { cn } from '../../lib/utils';
import LevelMeter from './LevelMeter';
import ReadAlong from './ReadAlong';
import useVoiceTest from './useVoiceTest';

const PROBLEMS = {
    denied: {
        pill: 'Microphone blocked',
        title: 'Microphone blocked',
        text: 'Click the lock or microphone icon in your browser’s address bar, allow the microphone for this site, then press Try again.',
    },
    nomic: {
        pill: 'No microphone found',
        title: 'No microphone found',
        text: 'Plug in or turn on a microphone, then press Try again.',
    },
    busy: {
        pill: 'Microphone busy',
        title: 'Your microphone is busy',
        text: 'Another app (like Zoom or Meet) is using it. Close that app, then press Try again.',
    },
};

const VERDICTS = {
    good: { Icon: CircleCheck, tone: 'text-success', title: 'Your microphone sounds great' },
    okay: { Icon: TriangleAlert, tone: 'text-[#B84A0F]', title: 'Good enough to record' },
    retry: { Icon: CircleAlert, tone: 'text-danger', title: 'Let’s try that again' },
};

const CHECK_ICONS = {
    pass: { Icon: CircleCheck, tone: 'text-success' },
    warn: { Icon: TriangleAlert, tone: 'text-[#B84A0F]' },
    fail: { Icon: CircleAlert, tone: 'text-danger' },
};

const HINT_TONES = { neutral: 'text-muted', success: 'text-success', warning: 'text-[#B84A0F]' };

/**
 * <VoiceCheck onHeard={setHeard} onDevice={setDeviceId} initialDeviceId="" />
 * onHeard(true) once a test passed (or passed with a warning); onDevice(id) with the picked microphone
 * ('' = the default) so the recording uses the same one.
 */
export default function VoiceCheck({ onHeard, onDevice, initialDeviceId = '' }) {
    const [test, tester] = useVoiceTest(initialDeviceId);
    const granted = test.permission === 'granted';
    const testing = test.phase === 'testing';
    const passed = Boolean(test.result) && test.result.verdict !== 'retry';
    const problem = PROBLEMS[test.permission];

    useEffect(() => {
        onHeard(passed);
    }, [passed, onHeard]);

    useEffect(() => {
        onDevice?.(test.deviceId);
    }, [test.deviceId, onDevice]);

    return (
        <Panel title="Let’s make sure we can hear you" action={<MicAccess test={test} onAllow={tester.allow} />}>
            {problem && (
                <Alert
                    variant="error"
                    title={problem.title}
                    className="mt-4"
                    actions={
                        <Button variant="secondary" size="sm" onClick={tester.allow}>
                            Try again
                        </Button>
                    }
                >
                    {problem.text}
                </Alert>
            )}
            {test.permission === 'unsupported' && (
                <Alert variant="error" title="This browser can’t use a microphone" className="mt-4">
                    Open Khameo in a recent version of Chrome, Edge, Firefox or Safari.
                </Alert>
            )}

            <label className="mt-4 block">
                <span className="text-sm font-semibold text-ink">Microphone</span>
                <span
                    className={cn(
                        'mt-1.5 flex h-12 items-center gap-3 rounded-xl border border-line bg-white px-4',
                        (!granted || testing) && 'opacity-60',
                    )}
                >
                    <Mic aria-hidden="true" className="size-4 shrink-0 text-ink" />
                    <select
                        value={test.deviceId}
                        onChange={(event) => tester.setDevice(event.target.value)}
                        disabled={!granted || testing}
                        className="h-full flex-1 bg-transparent text-xs text-ink outline-none"
                    >
                        <option value="">
                            {granted
                                ? `Default${test.devices[0] ? ` · ${test.devices[0].label}` : ''}`
                                : 'Allow the microphone to choose one'}
                        </option>
                        {test.devices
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
                <p className="mt-3 text-xs text-muted">{instruction(test)}</p>
                <ReadAlong phase={test.phase} wordIndex={test.wordIndex} />
                <LevelMeter levels={test.levels} />
                <TestStatus test={test} onStart={tester.startTest} onFinish={tester.finishTest} />
            </div>

            <div className="mt-4 flex items-center gap-3">
                <Button
                    variant="secondary"
                    size="sm"
                    disabled={!test.clip || testing}
                    aria-label={test.playing ? 'Stop playback' : 'Play test audio'}
                    onClick={tester.togglePlayback}
                >
                    {test.playing ? (
                        <>
                            <AudioLines aria-hidden="true" className="size-4 animate-pulse" />
                            Playing…
                            <Square aria-hidden="true" className="size-3 fill-current" />
                        </>
                    ) : (
                        <>
                            <Play aria-hidden="true" className="size-4" />
                            Play test audio
                        </>
                    )}
                </Button>
                <Button
                    variant="secondary"
                    size="sm"
                    disabled={!granted || test.phase !== 'done' || test.playing}
                    onClick={tester.startTest}
                >
                    <Repeat aria-hidden="true" className="size-4" />
                    Repeat test
                </Button>
                <div className="text-xs">
                    <p className="font-semibold text-ink">{clipLabel(test)}</p>
                    {test.playError ? (
                        <p role="alert" className="text-[11px] text-danger">
                            {test.playError}
                        </p>
                    ) : (
                        <p className="text-[11px] text-muted">Listen back to check that your voice sounds clear.</p>
                    )}
                </div>
            </div>

            <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted">
                <ShieldCheck aria-hidden="true" className="size-3.5" />
                This test won’t be included in your session. Recording starts only when you’re ready.
            </p>
        </Panel>
    );
}

/** Top-right of the panel: a button to allow the microphone until it's connected. */
function MicAccess({ test, onAllow }) {
    if (test.permission === 'granted') return <Pill tone="success">Microphone connected</Pill>;
    if (test.permission === 'checking') return <Pill>Checking microphone…</Pill>;
    if (test.permission === 'asking') {
        return (
            <Button size="sm" loading loadingText="Waiting for permission…">
                Allow microphone
            </Button>
        );
    }
    if (test.permission === 'prompt') {
        return (
            <Button size="sm" onClick={onAllow}>
                <Mic aria-hidden="true" className="size-4" />
                Allow microphone
            </Button>
        );
    }
    if (test.permission === 'unsupported') return <Pill tone="danger">Not supported</Pill>;
    return <Pill tone="danger">{PROBLEMS[test.permission]?.pill ?? 'Microphone off'}</Pill>;
}

/** Under the meter: Start test, the live hint while reading, or the measured result. */
function TestStatus({ test, onStart, onFinish }) {
    if (test.permission !== 'granted') {
        return <p className="mt-4 text-xs font-semibold text-muted">Allow your microphone to start the test.</p>;
    }

    if (test.phase === 'idle') {
        return (
            <Button size="sm" className="mt-4" onClick={onStart}>
                <Mic aria-hidden="true" className="size-4" />
                Start test
            </Button>
        );
    }

    if (test.phase === 'testing') {
        return (
            <div className="mt-4 flex items-center justify-center gap-3">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-danger">
                    <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-danger" />
                    {formatSeconds(test.elapsedMs / 1000)}
                </span>
                <p role="status" className={cn('text-xs font-semibold', HINT_TONES[test.hint?.tone ?? 'neutral'])}>
                    {test.hint?.text}
                </p>
                <Button variant="secondary" size="sm" onClick={onFinish}>
                    Finish test
                </Button>
            </div>
        );
    }

    const verdict = VERDICTS[test.result.verdict];
    return (
        <div role="status" className="mx-auto mt-4 max-w-[440px] text-left">
            <p className={cn('flex items-center justify-center gap-1.5 text-sm font-semibold', verdict.tone)}>
                <verdict.Icon aria-hidden="true" className="size-4" />
                {verdict.title}
            </p>
            <ul className="mt-3 divide-y divide-divider rounded-xl border border-divider bg-white">
                {test.result.checks.map((check) => {
                    const { Icon, tone } = CHECK_ICONS[check.state];
                    return (
                        <li key={check.id} className="flex gap-2.5 px-3.5 py-2.5">
                            <Icon aria-hidden="true" className={cn('mt-0.5 size-4 shrink-0', tone)} />
                            <div className="text-xs">
                                <p className="font-semibold text-ink">{check.label}</p>
                                <p className="text-[11px] text-muted">{check.detail}</p>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

function instruction(test) {
    if (test.phase === 'testing') return 'Read along at your normal pace. The words light up as you speak.';
    if (test.phase === 'done') return 'This is what you read:';
    return 'Press Start test, then read this passage out loud at your normal pace:';
}

function clipLabel(test) {
    if (typeof MediaRecorder === 'undefined') return 'Playback isn’t supported in this browser';
    if (test.phase === 'testing') return 'Recording your test…';
    if (test.clip) return `Test captured · ${formatSeconds(test.clip.seconds)}`;
    return 'No test yet';
}

/** 7.4 → "0:07" */
function formatSeconds(seconds) {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}