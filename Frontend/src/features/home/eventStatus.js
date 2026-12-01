// How each event status looks, and what its button says. Shared by every Home view.
// `tone` is a Pill tone; `dot` and `edge` are the colours used on the Week and Month calendars.

export const EVENT_STATUS = {
    live_today: {
        label: 'Live today',
        tone: 'danger',
        dot: 'bg-danger',
        edge: 'border-l-danger',
        action: 'Join',
        primary: true,
    },
    scheduled: { label: 'Scheduled', tone: 'success', dot: 'bg-brand', edge: 'border-l-brand', action: 'Start' },
    due_soon: { label: 'Due soon', tone: 'info', dot: 'bg-[#3756A6]', edge: 'border-l-[#3756A6]', action: 'Open' },
    confirmed: { label: 'Confirmed', tone: 'success', dot: 'bg-brand', edge: 'border-l-brand', action: 'Open' },
    joined: { label: 'You’re in', tone: 'success', dot: 'bg-brand', edge: 'border-l-brand', action: 'Open' },
    not_started: { label: 'Not started', tone: 'warning', dot: 'bg-accent', edge: 'border-l-accent', action: 'Open' },
    needs_setup: { label: 'Needs setup', tone: 'warning', dot: 'bg-accent', edge: 'border-l-accent', action: 'Set up' },
    done: { label: 'Done', tone: 'neutral', dot: 'bg-muted', edge: 'border-l-line', action: 'View' },
};

/** The status config for an event, with a safe fallback for unknown statuses from the API. */
export function statusOf(event) {
    return (
        EVENT_STATUS[event.status] ?? {
            label: event.status,
            tone: 'neutral',
            dot: 'bg-muted',
            edge: 'border-l-line',
            action: 'Open',
        }
    );
}