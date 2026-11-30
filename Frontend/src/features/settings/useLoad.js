// Loads data once for a Settings page and keeps it in state.

import { useCallback, useEffect, useState } from 'react';

/**
 * const { data, setData, loading, error, reload } = useLoad(getSecurity);
 * `load` must be a function that doesn't change between renders (a function from settings.api.js is).
 * `setData` lets the page update what it shows after a save, without loading again.
 */
export default function useLoad(load) {
    const [state, setState] = useState({ data: null, loading: true, error: null });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        load()
            .then((data) => active && setState({ data, loading: false, error: null }))
            .catch((error) => active && setState({ data: null, loading: false, error }));
        return () => {
            active = false;
        };
    }, [load, attempt]);

    const setData = useCallback((update) => {
        setState((current) => ({
            ...current,
            data: typeof update === 'function' ? update(current.data) : update,
        }));
    }, []);

    const reload = useCallback(() => {
        setState((current) => ({ ...current, loading: true, error: null }));
        setAttempt((count) => count + 1);
    }, []);

    return { ...state, setData, reload };
}