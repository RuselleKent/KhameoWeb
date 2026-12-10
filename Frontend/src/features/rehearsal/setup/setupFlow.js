// Real Time Rehearsal's "Set up your session": the same five steps as Solo Practice
// (features/practice/setup), with its own addresses, draft and session.

import { currentFile, deliveryLabel } from '../../practice/setup/setupDraft';
import { createRehearsal } from './setup.api';

export const REHEARSAL_FLOW = {
    name: 'Real Time Rehearsal',
    homeUrl: '/rehearsal',
    setupUrl: '/rehearsal/new/setup',
    draftKey: 'khameo.rehearsalSetup',
    createSession: (payload, draft) =>
        createRehearsal({
            ...payload,
            // Labels the mock keeps for the microphone page. The backend builds these itself.
            delivery_label: deliveryLabel(draft).split(' · ').slice(0, 2).join(' · '),
            material_label: materialLabel(draft),
        }),
    micCheckUrl: (sessionId) => `/rehearsal/${sessionId}/start`,
};

/** "Defense.pptx · 14 slides", "Script.docx · 620 words" or "5 questions". */
function materialLabel(draft) {
    if (draft.delivery.method === 'practice') return `${draft.content.questions.length} questions`;
    const file = currentFile(draft);
    return file.kind === 'slides' ? `${file.name} · ${file.slides} slides` : `${file.name} · ${file.words} words`;
}
