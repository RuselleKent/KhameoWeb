// FRONTEND ONLY: no backend yet (the session summary comes from getRehearsal in setup.api.js; the mic
// test runs only in the browser and nothing is uploaded).
// Test your microphone (/rehearsal/:sessionId/start), opened by "Start now" on the setup review.
// The recording screen isn't built yet: "Start recording" opens a placeholder (/rehearsal/:sessionId/live).

import { useCallback, useState } from 'react';
import { Check } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import { getRehearsal } from './setup.api';
import { clearDraft, stepUrl } from './setupDraft';
import SetupFooter from './SetupFooter';
import VoiceCheck from '../../mic-test/VoiceCheck';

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
                            <VoiceCheck onHeard={setHeard} />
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

function readyHint(session, heard) {
    if (!session) return '';
    if (!heard) return 'Do the microphone test to continue.';
    return `All set? Your ${session.time_limit}-minute rehearsal is ready.`;
}