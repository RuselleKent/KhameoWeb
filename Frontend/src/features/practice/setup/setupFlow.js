// What differs between the places that use "Set up your session" (SetupLayout and its five steps).
// Solo Practice's is here; Real Time Rehearsal's is in features/rehearsal/setup/setupFlow.js.
// {
//   name, homeUrl         the area's name, and where Cancel goes
//   setupUrl              where step 1 is; the other steps are under it
//   draftKey              sessionStorage key, so the two drafts never mix
//   createSession(payload, draft) → { id, title, starts_at }
//   micCheckUrl(id)       where "Start now" goes
// }

import { createPracticeSession } from './setup.api';
import { SOLO_DRAFT_KEY, SOLO_SETUP_URL } from './setupDraft';

export const SOLO_FLOW = {
    name: 'Solo Practice',
    homeUrl: '/practice',
    setupUrl: SOLO_SETUP_URL,
    draftKey: SOLO_DRAFT_KEY,
    createSession: (payload) => createPracticeSession(payload),
    micCheckUrl: (sessionId) => `/practice/${sessionId}/mic-check`,
};
