// Small date helpers for the Home calendars. All in the user's own time zone.

const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const monthYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'short' });
const shortDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });

/** "3:00 PM" */
export const formatTime = (value) => timeFormat.format(new Date(value));
/** "Monday, October 26, 2026" */
export const formatLongDate = (value) => longDate.format(new Date(value));
/** "October 2026" */
export const formatMonthYear = (value) => monthYear.format(new Date(value));
/** "Oct" */
export const formatShortMonth = (value) => shortMonth.format(new Date(value));
/** "Oct 26" */
export const formatShortDay = (value) => shortDay.format(new Date(value));
/** "Mon" */
export const formatWeekday = (value) => weekday.format(new Date(value));

/** A copy of `date` at midnight. */
export function startOfDay(date) {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
}

export function addDays(date, days) {
    const copy = new Date(date);
    copy.setDate(copy.getDate() + days);
    return copy;
}

/** Monday of the week `date` is in (weeks run Monday to Sunday). */
export function startOfWeek(date) {
    const day = startOfDay(date);
    const offset = (day.getDay() + 6) % 7;
    return addDays(day, -offset);
}

export function startOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date, months) {
    return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

export function isSameDay(a, b) {
    return startOfDay(a).getTime() === startOfDay(b).getTime();
}

/** "Today", "Tomorrow" or "Oct 28", then ", 3:00 PM". */
export function formatWhen(value) {
    const date = new Date(value);
    const today = new Date();
    const dayLabel = isSameDay(date, today)
        ? 'Today'
        : isSameDay(date, addDays(today, 1))
          ? 'Tomorrow'
          : formatShortDay(date);
    return `${dayLabel}, ${formatTime(date)}`;
}

/** 4 → "+4", -1 → "−1", 0 → "±0". */
export function formatChange(number) {
    if (number > 0) return `+${number}`;
    if (number < 0) return `−${Math.abs(number)}`;
    return '±0';
}

/** The Monday a month grid starts on: the week of the 1st (it can be in the month before). */
export function monthGridStart(month) {
    return startOfWeek(month);
}

/** How many days the month grid shows: whole weeks from monthGridStart to the end of the month (28, 35 or 42). */
export function monthGridLength(month) {
    const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const days = Math.round((startOfDay(lastDay) - monthGridStart(month)) / 86_400_000) + 1;
    return Math.ceil(days / 7) * 7;
}

/** "Good morning" / "Good afternoon" / "Good evening" for the current hour. */
export function greetingFor(date) {
    const hour = date.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
}