// FRONTEND ONLY: the Settings pages of a public group's Primary Host, in menu order. No backend calls.
// `to` is added to /groups/:groupId/settings ('' is the first page). Used by SettingsNav on each page.

export const PUBLIC_HOST_SETTINGS = [
    { to: '', label: 'Group profile' },
    { to: 'welcome', label: 'Welcome screen' },
    { to: 'access', label: 'Access & activity' },
];