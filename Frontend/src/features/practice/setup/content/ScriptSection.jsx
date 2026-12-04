// FRONTEND ONLY: no backend yet. One section of a Memorized script: its exact script, which you can edit,
// and its key points (the cues that show while you rehearse). While splitting, the script shows as
// paragraphs with "New section starts here" between them.

import { countWords, paragraphsOf } from './sectionEdits';
import KeyPoints from './KeyPoints';

const SPEAKING_WORDS_PER_MINUTE = 130;

/**
 * `onChange(changes)` saves { script } or { points }. `onSplitAt(index)` splits before that paragraph.
 * Paragraphs are separated by a blank line, so adding one in the script adds a place to split.
 */
export default function ScriptSection({ section, onChange, splitting, onSplitAt }) {
    const script = section.script ?? '';
    const words = countWords(script);
    const seconds = Math.round((words / SPEAKING_WORDS_PER_MINUTE) * 60);

    if (splitting) {
        return (
            <div>
                <p className="mb-2 text-xs text-muted">
                    Paragraphs are split by a blank line. To split somewhere else, cancel and add a blank line in the
                    script first.
                </p>
                <ol className="space-y-2">
                    {paragraphsOf(script).map((paragraph, index) => (
                        <li key={`${index}-${paragraph.slice(0, 20)}`}>
                            {index > 0 && (
                                <button
                                    type="button"
                                    onClick={() => onSplitAt(index)}
                                    className="mb-2 flex w-full items-center gap-2 text-[10px] font-semibold text-brand-dark"
                                >
                                    <span className="h-px flex-1 border-t border-dashed border-brand" />
                                    <span className="rounded-md bg-brand-dark px-2 py-1 text-white hover:bg-brand">
                                        New section starts here
                                    </span>
                                    <span className="h-px flex-1 border-t border-dashed border-brand" />
                                </button>
                            )}
                            <p className="rounded-lg bg-canvas px-3 py-2 text-xs leading-relaxed whitespace-pre-line text-ink">
                                {paragraph}
                            </p>
                        </li>
                    ))}
                </ol>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div>
                <div className="flex items-baseline justify-between gap-3">
                    <label htmlFor={`script-${section.id}`} className="text-xs font-semibold text-ink">
                        Script
                    </label>
                    <span className="text-[11px] text-muted">
                        {words} words · about {formatSpeaking(seconds)} to say
                    </span>
                </div>
                <textarea
                    id={`script-${section.id}`}
                    value={script}
                    onChange={(event) => onChange({ script: event.target.value })}
                    placeholder="Type or paste what you'll say in this section. Leave a blank line between paragraphs."
                    className={
                        'mt-1.5 field-sizing-content min-h-32 w-full resize-y rounded-lg border bg-white px-3 py-2 ' +
                        'text-xs leading-relaxed text-ink outline-none focus:border-brand ' +
                        (words === 0 ? 'border-danger' : 'border-field')
                    }
                />
                {words === 0 && <p className="mt-1 text-[11px] text-danger">This section needs its script.</p>}
            </div>

            <div>
                <p className="mb-1.5 text-xs font-semibold text-ink">Key points · your cues while rehearsing</p>
                <KeyPoints section={section} onChange={(points) => onChange({ points })} />
            </div>
        </div>
    );
}

/** "45 sec" or "1 min 20 sec". */
function formatSpeaking(seconds) {
    if (seconds < 60) return `${seconds} sec`;
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return rest ? `${minutes} min ${rest} sec` : `${minutes} min`;
}