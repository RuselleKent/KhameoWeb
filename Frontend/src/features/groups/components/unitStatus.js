// How each Unit status and staff role is shown. Shared by the Units pages.

export const UNIT_STATUS = {
    active: { label: 'Open', tone: 'success' },
    closed: { label: 'Closed', tone: 'warning' },
    archived: { label: 'Archived', tone: 'neutral' },
};

export const STAFF_ROLE_LABELS = {
    co_host: 'Co-Host',
    coach: 'Coach',
};

/** ['Rina', 'Marco'] → "Rina, Marco"; [] → "—". */
export function namesOrDash(names) {
    return names.length ? names.join(', ') : '—';
}