// FRONTEND ONLY: Laravel isn't connected yet (see live.api.js). React's view of one recording (LiveRecorder.js).

import { useEffect, useMemo, useState } from 'react';
import LiveRecorder from './LiveRecorder';

/**
 * const live = useLiveRecording(sessionId);
 * live.status, live.elapsedMs, live.levels, live.transcription, live.transcript.paragraphs, live.interim,
 * live.error, live.preview (see LiveRecorder.js) · live.start(deviceId) · live.pause() · live.resume() ·
 * live.stop() · live.mark(section, item, label)
 * The actions stay the same function for the whole recording, so effects can depend on them safely.
 */
export default function useLiveRecording(sessionId) {
    const [recorder] = useState(() => new LiveRecorder(sessionId));
    const [snapshot, setSnapshot] = useState(recorder.snapshot);

    useEffect(() => {
        recorder.listen(setSnapshot);
        return () => recorder.destroy();
    }, [recorder]);

    const actions = useMemo(
        () => ({
            start: (deviceId) => recorder.start(deviceId),
            pause: () => recorder.pause(),
            resume: () => recorder.resume(),
            stop: () => recorder.stop(),
            mark: (section, item, label) => recorder.mark(section, item, label),
        }),
        [recorder],
    );

    return { ...snapshot, ...actions };
}