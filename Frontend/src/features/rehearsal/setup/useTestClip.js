// FRONTEND ONLY: no backend yet. Records a short clip from the microphone in the browser so you can
// hear yourself before recording. The clip is never uploaded or saved.

import { useEffect, useState } from 'react';

const CLIP_SECONDS = 8;

/**
 * const clip = useTestClip(stream);
 * clip.status: 'waiting' (no mic yet) | 'recording' | 'ready' | 'unsupported'
 * clip.url: an audio URL to play once ready; clip.seconds: how long it is.
 * Mount it again (a new React key) to record a new clip.
 */
export default function useTestClip(stream) {
    const supported = typeof MediaRecorder !== 'undefined';
    // The finished clip, and the stream it was recorded from.
    const [clip, setClip] = useState({ from: null, url: null, seconds: 0 });

    useEffect(() => {
        if (!stream || !supported) return undefined;
        const recorder = new MediaRecorder(stream);
        const chunks = [];
        let url = null;
        let stopped = false;
        const startedAt = performance.now();

        recorder.ondataavailable = (event) => chunks.push(event.data);
        recorder.onstop = () => {
            if (stopped) return;
            url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
            const seconds = Math.round((performance.now() - startedAt) / 1000);
            setClip({ from: stream, url, seconds });
        };
        recorder.start();
        const timer = setTimeout(() => recorder.state === 'recording' && recorder.stop(), CLIP_SECONDS * 1000);

        return () => {
            stopped = true;
            clearTimeout(timer);
            if (recorder.state === 'recording') recorder.stop();
            if (url) URL.revokeObjectURL(url);
        };
    }, [stream, supported]);

    if (!supported) return { status: 'unsupported', url: null, seconds: 0 };
    if (!stream) return { status: 'waiting', url: null, seconds: 0 };
    if (clip.from !== stream) return { status: 'recording', url: null, seconds: 0 };
    return { status: 'ready', url: clip.url, seconds: clip.seconds };
}