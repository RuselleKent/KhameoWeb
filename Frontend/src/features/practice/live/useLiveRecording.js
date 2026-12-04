// FRONTEND ONLY: Laravel isn't connected yet (see live.api.js). React's view of one recording (LiveRecorder.js).

import { useEffect, useState } from 'react';
import LiveRecorder from './LiveRecorder';

/**
 * const live = useLiveRecording(sessionId);
 * live.status, live.elapsedMs, live.levels, live.transcription, live.transcript.paragraphs, live.interim,
 * live.error, live.preview (see LiveRecorder.js) · live.start(deviceId) · live.pause() · live.resume() ·
 * live.stop() · live.mark(section, item, label)
 */
export default function useLiveRecording(sessionId) {
    const [recorder] = useState(() => new LiveRecorder(sessionId));
    const [snapshot, setSnapshot] = useState(recorder.snapshot);

    useEffect(() => {
        recorder.listen(setSnapshot);
        return () => recorder.destroy();
    }, [recorder]);

    return {
        ...snapshot,
        start: (deviceId) => recorder.start(deviceId),
        pause: () => recorder.pause(),
        resume: () => recorder.resume(),
        stop: () => recorder.stop(),
        mark: (section, item, label) => recorder.mark(section, item, label),
    };
}