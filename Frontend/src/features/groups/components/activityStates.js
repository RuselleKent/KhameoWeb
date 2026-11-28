// FRONTEND ONLY: how each activity state looks (pill colour and progress bar colour).
// Shared by the Activities page, the Unit page and ActivityCard.

export const ACTIVITY_STATES = {
    scheduled: { label: 'Scheduled', tone: 'info', bar: 'bg-[#3756A6]' },
    open: { label: 'Open', tone: 'success', bar: 'bg-[#4E9F84]' },
    locked: { label: 'Locked', tone: 'warning', bar: 'bg-accent' },
    published: { label: 'Published', tone: 'solid', bar: 'bg-brand' },
};