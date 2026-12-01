// FRONTEND ONLY: no backend yet. Listens to the microphone in the browser (nothing is recorded or sent)
// so the mic test can show a live level and check that the mic works.

import { useEffect, useState } from 'react';

const SAMPLES = 24; // bars in the level meter
const UPDATE_MS = 80; // how often the meter moves
const GOOD_LEVEL = 0.12; // loud enough to count as speech
const QUIET_LEVEL = 0.04; // quiet enough to count as low background noise
const WARM_UP_MS = 800; // ignore the first moment while the mic settles

/**
 * const mic = useMicrophone(deviceId);
 * mic.permission: 'asking' | 'granted' | 'denied' | 'unsupported'
 * mic.devices: [{ deviceId, label }], mic.levels: last few levels (0–1, oldest first),
 * mic.levelGood: speech was heard, mic.noiseLow: the quietest moment was quiet enough.
 * mic.stream: the live MediaStream once granted (used to record a short test clip), otherwise null.
 */
export default function useMicrophone(deviceId) {
    const supported = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
    const [state, setState] = useState({
        permission: supported ? 'asking' : 'unsupported',
        devices: [],
        levels: Array(SAMPLES).fill(0),
        peak: 0,
        floor: 1,
        stream: null,
    });

    useEffect(() => {
        if (!supported) return undefined;
        let stream;
        let context;
        let timer;
        let cancelled = false;

        navigator.mediaDevices
            .getUserMedia({ audio: deviceId ? { deviceId: { exact: deviceId } } : true })
            .then(async (granted) => {
                if (cancelled) {
                    granted.getTracks().forEach((track) => track.stop());
                    return;
                }
                stream = granted;
                const all = await navigator.mediaDevices.enumerateDevices();
                const devices = all
                    .filter((device) => device.kind === 'audioinput')
                    .map((device, index) => ({
                        deviceId: device.deviceId,
                        label: device.label || `Microphone ${index + 1}`,
                    }));

                context = new AudioContext();
                const analyser = context.createAnalyser();
                analyser.fftSize = 1024;
                context.createMediaStreamSource(stream).connect(analyser);
                const samples = new Float32Array(analyser.fftSize);
                const startedAt = performance.now();

                setState((current) => ({ ...current, permission: 'granted', devices, peak: 0, floor: 1, stream }));

                timer = setInterval(() => {
                    analyser.getFloatTimeDomainData(samples);
                    const rms = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
                    const level = Math.min(1, rms * 4);
                    const settled = performance.now() - startedAt > WARM_UP_MS;
                    setState((current) => ({
                        ...current,
                        levels: [...current.levels.slice(1), level],
                        peak: Math.max(current.peak, level),
                        floor: settled ? Math.min(current.floor, level) : current.floor,
                    }));
                }, UPDATE_MS);
            })
            .catch(() => {
                if (!cancelled) setState((current) => ({ ...current, permission: 'denied' }));
            });

        return () => {
            cancelled = true;
            clearInterval(timer);
            stream?.getTracks().forEach((track) => track.stop());
            context?.close();
        };
    }, [deviceId, supported]);

    return {
        permission: state.permission,
        devices: state.devices,
        levels: state.levels,
        levelGood: state.peak >= GOOD_LEVEL,
        noiseLow: state.floor <= QUIET_LEVEL,
        stream: state.stream,
    };
}