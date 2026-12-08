// FRONTEND ONLY: no backend yet. The Analytics filters live in the address
// (/analytics?range=7d&source=solo), so a refresh or a shared link opens the same view.

import { useSearchParams } from 'react-router-dom';

export const RANGES = [
    { id: '7d', label: 'Last 7 days', phrase: 'the last 7 days' },
    { id: '30d', label: 'Last 30 days', phrase: 'the last 30 days' },
    { id: 'all', label: 'All time', phrase: 'all time' },
];

// Values that are left out of the address.
const DEFAULTS = { range: '30d', source: 'all' };

export default function useAnalyticsParams() {
    const [params, setParams] = useSearchParams();

    const requestedRange = params.get('range');
    const range = RANGES.some((item) => item.id === requestedRange) ? requestedRange : DEFAULTS.range;
    const source = params.get('source') || DEFAULTS.source;

    /** update({ range: '7d' }) or update({ source: 'solo' }). */
    function update(changes) {
        setParams(
            (current) => {
                const next = new URLSearchParams(current);
                Object.entries(changes).forEach(([key, value]) => {
                    if (value == null || value === DEFAULTS[key]) next.delete(key);
                    else next.set(key, value);
                });
                return next;
            },
            { replace: true },
        );
    }

    return { filters: { range, source }, update };
}
