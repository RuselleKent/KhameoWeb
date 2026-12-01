// FRONTEND ONLY: no backend yet. The Library's view, filters and page live in the address
// (/library?view=list&source=solo&page=2), so a refresh or a shared link opens the same thing.

import { useSearchParams } from 'react-router-dom';

export const VIEWS = ['cards', 'list', 'week', 'month'];

export const SORTS = [
    { id: 'newest', label: 'Newest first' },
    { id: 'oldest', label: 'Oldest first' },
    { id: 'highest', label: 'Highest score' },
    { id: 'lowest', label: 'Lowest score' },
];

export const PAGE_SIZES = [10, 20, 50];

// Values that are left out of the address.
const DEFAULTS = { view: 'cards', source: 'all', q: '', sort: 'newest', page: '1', per_page: '10' };

export default function useLibraryParams() {
    const [params, setParams] = useSearchParams();

    const read = (key) => params.get(key) ?? DEFAULTS[key];
    const view = VIEWS.includes(read('view')) ? read('view') : DEFAULTS.view;
    const sort = SORTS.some((item) => item.id === read('sort')) ? read('sort') : DEFAULTS.sort;
    const perPage = PAGE_SIZES.includes(Number(read('per_page'))) ? Number(read('per_page')) : 10;
    const page = Math.max(1, Math.floor(Number(read('page'))) || 1);

    /**
     * update({ source: 'solo' }). Any change other than the page itself goes back to page 1,
     * so a new filter never opens on an empty page.
     */
    function update(changes) {
        setParams(
            (current) => {
                const next = new URLSearchParams(current);
                Object.entries(changes).forEach(([key, value]) => {
                    const text = value == null ? '' : String(value);
                    if (text === '' || text === DEFAULTS[key]) next.delete(key);
                    else next.set(key, text);
                });
                if (!('page' in changes)) next.delete('page');
                return next;
            },
            { replace: true },
        );
    }

    return {
        view,
        filters: { source: read('source'), q: read('q'), sort },
        page,
        perPage,
        update,
    };
}