// FRONTEND ONLY: wording shared by the Solo Practice pages (no backend calls).

/** How each delivery method is named on screen. */
export const DELIVERY_LABELS = {
    visual: 'Guided · Visual outlines',
    memorized: 'Guided · Memorized script',
    question: 'Practice question',
};

/**
 * "Up to 15 min", "About 30 min", "About 90 min".
 * The setup offers up to 15, 30 and 60 minutes, or a custom duration up to 90 minutes.
 */
export function formatDuration(minutes) {
    return minutes <= 15 ? 'Up to 15 min' : `About ${minutes} min`;
}

/** 252 → "4:12" */
export function formatLength(seconds) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

/** "2 hours ago", "just now", "3 days ago". */
export function formatAgo(value) {
    const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60_000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    const days = Math.round(hours / 24);
    return `${days} day${days === 1 ? '' : 's'} ago`;
}

const dayMonthYear = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/** "November 10, 2026" */
export function formatDate(value) {
    return dayMonthYear.format(new Date(value));
}