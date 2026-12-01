// FRONTEND ONLY: no backend yet. Loads data for the current filters and loads again when they change.

import { useCallback, useEffect, useState } from 'react';

/**
 * const { data, loading, error, reload } = useKeyedLoad(key, () => getSessions(filters));
 * `key` is a string of everything the request depends on; a new key starts a new request.
 * While it loads, `data` keeps the previous answer so the view doesn't jump.
 */
export default function useKeyedLoad(key, load) {
    const [attempt, setAttempt] = useState(0);
    const requestKey = `${key}#${attempt}`;
    const [state, setState] = useState({ key: null, data: null, error: null });

    useEffect(() => {
        let active = true;
        load()
            .then((data) => active && setState({ key: requestKey, data, error: null }))
            .catch((error) => active && setState((current) => ({ key: requestKey, data: current.data, error })));
        return () => {
            active = false;
        };
        // `load` is rebuilt every render; `requestKey` changes exactly when a new request is needed.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [requestKey]);

    const reload = useCallback(() => setAttempt((count) => count + 1), []);

    return { data: state.data, error: state.error, loading: state.key !== requestKey, reload };
}