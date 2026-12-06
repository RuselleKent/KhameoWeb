// FRONTEND ONLY: no backend. Connects a VoiceTester (the microphone test) to a component.

import { useEffect, useState, useSyncExternalStore } from 'react';
import VoiceTester from './VoiceTester';

/**
 * const [test, tester] = useVoiceTest(initialDeviceId);
 * `test` is the current state (see VoiceTester.js); `tester` has the actions:
 * allow(), setDevice(id), startTest(), finishTest(), togglePlayback().
 */
export default function useVoiceTest(initialDeviceId = '') {
    const [tester] = useState(() => new VoiceTester(initialDeviceId));
    const test = useSyncExternalStore(tester.subscribe, tester.getSnapshot);

    useEffect(() => {
        tester.connect();
        return () => tester.disconnect();
    }, [tester]);

    return [test, tester];
}