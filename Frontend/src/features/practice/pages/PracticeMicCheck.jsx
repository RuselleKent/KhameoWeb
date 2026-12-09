// FRONTEND ONLY: Laravel isn't connected yet (the session comes from getPracticeSession in live/live.api.js; the
// microphone test runs only in the browser and nothing is uploaded).
// Solo Practice · Test your microphone (/practice/:sessionId/mic-check), opened by "Start now" on the setup review.
// It also checks that the recording service (the Brain) answers, since the recording room streams to it.
// "Start recording" opens the recording room with the picked microphone.
// Opened from a report ("Practice again"), it also shows that report's "Focus your next rehearsal" points.

import { useCallback, useEffect, useState } from 'react';
import { Check, Radio, RefreshCw } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import SetupFooter from '../../rehearsal/setup/SetupFooter';
import VoiceCheck from '../../mic-test/VoiceCheck';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import { checkBrain, getPracticeSession } from '../live/live.api';
import { DELIVERY_LABELS, formatDuration } from '../practiceText';
import { stepUrl } from '../setup/setupDraft';

const DEVICE_KEY = 'khameo.micDeviceId';

const TIPS = [
    'Find a quiet space with minimal background noise.',
    'Keep your microphone a comfortable distance away.',
    'Take a breath. You can pause up to 3 times.',
];

export default function PracticeMicCheck() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    // [{ title, text }] from the report that sent you here (kept in the page's history, so a reload keeps it).
    const focus = useLocation().state?.focus ?? [];
    const load = useCallback(() => getPracticeSession(sessionId), [sessionId]);
    const { data: session, loading, error, reload } = useLoad(load);
    const [heard, setHeard] = useState(false);
    const [deviceId, setDeviceId] = useState('');
    const [brain, setBrain] = useState({ checking: true, reachable: false, transcription: false });

    const recheck = useCallback(() => {
        setBrain((current) => ({ ...current, checking: true }));
        checkBrain().then((result) => setBrain({ checking: false, ...result }));
    }, []);

    useEffect(() => {
        let active = true;
        checkBrain().then((result) => active && setBrain({ checking: false, ...result }));
        return () => {
            active = false;
        };
    }, []);

    function startRecording() {
        try {
            // The room uses it too after a reload (it falls back to the default if the mic is gone).
            localStorage.setItem(DEVICE_KEY, deviceId);
        } catch {
            // Storage blocked: after a reload the room uses the default microphone.
        }
        navigate(`/practice/${sessionId}/record`, { state: { deviceId } });
    }

    const ready = Boolean(session) && heard && brain.reachable;

    return (
        <section className="flex min-h-[calc(100dvh-4rem)] flex-col">
            <title>Test your microphone · Khameo</title>
            <h1 className="text-[32px] leading-tight text-ink">Test your microphone</h1>
            <p className="mt-1 text-xs text-muted">Solo Practice · Before you begin</p>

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
                            <VoiceCheck onHeard={setHeard} onDevice={setDeviceId} />
                            <aside className="space-y-4">
                                <SessionSummary session={session} />
                                {focus.length > 0 && <FocusCard focus={focus} />}
                                <BrainStatus brain={brain} onRetry={recheck} />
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

            <SetupFooter
                back={stepUrl(4)}
                backLabel="Back to review"
                cancelTo="/practice"
                hint={readyHint(session, heard, brain)}
            >
                <Button size="sm" disabled={!ready} onClick={startRecording}>
                    Start recording
                </Button>
            </SetupFooter>
        </section>
    );
}

function SessionSummary({ session }) {
    const rows = [
        ['Estimated time', formatDuration(session.estimated_minutes)],
        ['Target audience', session.audiences.join(', ')],
        ['Delivery', DELIVERY_LABELS[session.mode]],
        session.mode === 'question'
            ? ['Questions', `${session.questions.length} questions`]
            : ['Material', materialLabel(session.material)],
    ];

    return (
        <Panel title="Your rehearsal">
            <p className="mt-3 text-sm font-semibold text-ink">{session.title}</p>
            <dl className="mt-2 divide-y divide-divider border-t border-divider">
                {rows.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 py-2.5 text-xs">
                        <dt className="shrink-0 text-muted">{label}</dt>
                        <dd className="min-w-0 truncate text-right font-semibold text-ink" title={value}>
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
        </Panel>
    );
}

/** What the last report said to work on, carried over by "Practice again". */
function FocusCard({ focus }) {
    return (
        <Panel title="Focus your next rehearsal">
            <ol className="mt-3 space-y-3">
                {focus.map((item, index) => (
                    <li key={item.title}>
                        <p className="text-[13px] font-semibold text-[#B84A0F]">
                            {focus.length > 1 ? `${index + 1} · ` : ''}
                            {item.title}
                        </p>
                        <p className="mt-1 text-xs text-ink">{item.text}</p>
                    </li>
                ))}
            </ol>
        </Panel>
    );
}

/** Whether the recording service answers, and whether live words will show. */
function BrainStatus({ brain, onRetry }) {
    const [tone, label, text] = brain.checking
        ? ['neutral', 'Checking', 'Checking the recording service…']
        : !brain.reachable
          ? ['danger', 'Can’t connect', 'We can’t reach the recording service. Check your connection and try again.']
          : brain.transcription
            ? ['success', 'Ready', 'Your words will appear on screen as you speak.']
            : ['warning', 'Recording only', 'Live words are off right now. Your recording and evaluation still work.'];

    return (
        <Panel title="Live transcription" action={<Pill tone={tone}>{label}</Pill>}>
            <p className="mt-3 flex gap-2 text-xs text-ink">
                <Radio aria-hidden="true" className="size-4 shrink-0 text-brand" />
                {text}
            </p>
            {!brain.checking && !brain.reachable && (
                <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
                    <RefreshCw aria-hidden="true" className="size-4" />
                    Try again
                </Button>
            )}
        </Panel>
    );
}

function materialLabel(material) {
    if (!material) return 'Not uploaded';
    const size = material.kind === 'slides' ? `${material.slides} slides` : `${material.words} words`;
    return `${material.name} · ${size}`;
}

function readyHint(session, heard, brain) {
    if (!session) return '';
    if (!brain.checking && !brain.reachable) return 'We can’t reach the recording service yet.';
    if (!heard) return 'Do the microphone test to continue.';
    return `All set? Estimated time: ${formatDuration(session.estimated_minutes).toLowerCase()}.`;
}