// Short time words for group pages: "now", "5m", "2h", "3d", then "Oct 24".

import { formatShortDay } from '../../home/dates';

/** ISO time → "now", "5m", "2h", "3d", or "Oct 24" after a week. */
export function timeAgo(iso) {
    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h`;
    if (minutes < 60 * 24 * 7) return `${Math.round(minutes / (60 * 24))}d`;
    return formatShortDay(iso);
}

/** 65 → "1:05". Null → "—". */
export function formatSeconds(seconds) {
    if (seconds === null || seconds === undefined) return '—';
    return `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`;
}

/** "Jane Cruz" → "JC". */
export function initials(name) {
    return (name ?? '')
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}
