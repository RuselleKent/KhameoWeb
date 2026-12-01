// FRONTEND ONLY: no backend yet. Small formatters for Library lengths and times.

/** 975 → "16:15" (minutes:seconds). */
export function formatLength(seconds) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

/** 4800 → "1h 20m", 1380 → "23 min". */
export function formatSpeaking(seconds) {
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** 1 → "1 try", 3 → "3 tries". */
export function formatTries(count) {
    return `${count} ${count === 1 ? 'try' : 'tries'}`;
}

/** Rounded average of a list of numbers (0 when empty). */
export function averageOf(numbers) {
    if (numbers.length === 0) return 0;
    return Math.round(numbers.reduce((sum, value) => sum + value, 0) / numbers.length);
}