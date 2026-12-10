// FRONTEND ONLY: no backend yet (uploads go to your local Brain, AI questions answer from sample data; see setup.api.js).
// Setup step 4 (…/new/setup/content) in Solo Practice and Real Time Rehearsal:
// - Visual outlines and Memorized script: first the upload screen (drop area and what happens next).
//   Once a file is in, the file bar sits on top and the section editor uses the full width below it.
//   "Change file" asks first, then clears the file and its sections and goes back to the upload screen.
//   If the AI was down, the upload is split by rules and a notice above the editor says to check the sections.
// - Practice question: a topic, AI-written questions and your own.

import { useOutletContext } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import QuestionsEditor from '../content/QuestionsEditor';
import SectionEditor from '../content/SectionEditor';
import UploadedFile from '../content/UploadedFile';
import UploadPanel from '../content/UploadPanel';
import { currentFile, emptyRemoved, uploadKind } from '../setupDraft';

export default function ContentStep() {
    const { draft, change } = useOutletContext();
    const { content } = draft;

    function setContent(update) {
        change({ content: { ...content, ...update } });
    }

    if (draft.delivery.method === 'practice') {
        return <QuestionsEditor draft={draft} setContent={setContent} />;
    }

    const kind = uploadKind(draft);
    // A file uploaded for the other goal (before switching on step 3) doesn't count here.
    const file = currentFile(draft);

    if (!file) {
        return (
            <UploadPanel
                kind={kind}
                onUploaded={(result) =>
                    setContent({
                        file: result.file,
                        slides: toLookup(result.slides),
                        sections: result.sections,
                        removed: emptyRemoved(),
                        notices: result.warnings ?? [],
                    })
                }
            />
        );
    }

    return (
        <div className="space-y-4">
            <UploadedFile
                file={file}
                onChange={() =>
                    setContent({ file: null, slides: {}, sections: [], removed: emptyRemoved(), notices: [] })
                }
            />
            {(content.notices ?? []).map((notice) => (
                <Alert
                    key={notice.code}
                    variant="warning"
                    actions={
                        <button
                            type="button"
                            onClick={() =>
                                setContent({ notices: content.notices.filter((item) => item.code !== notice.code) })
                            }
                            className="text-sm font-semibold text-ink underline underline-offset-2"
                        >
                            Got it
                        </button>
                    }
                >
                    {notice.message}
                </Alert>
            ))}
            <SectionEditor
                // A new upload starts the editor (and its undo history) again.
                key={file.id}
                kind={kind === 'slides' ? 'slides' : 'points'}
                sections={content.sections}
                slides={content.slides}
                // Drafts saved before the Removed tab existed have no `removed` yet.
                removed={content.removed ?? emptyRemoved()}
                onChange={({ sections, removed }) => setContent({ sections, removed })}
            />
        </div>
    );
}

/** [{ id, … }] → { [id]: { id, … } } (scripts have no slides). */
function toLookup(list = []) {
    return Object.fromEntries(list.map((item) => [item.id, item]));
}