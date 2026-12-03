// FRONTEND ONLY: no backend yet. The key points of one script section (Memorized script). They are the
// only cues that show while you rehearse, so you can edit, add or remove them.

import { useState } from 'react';
import { Plus, X } from 'lucide-react';

/** `onChange(points)` saves the section's key points: [{ id, text }]. */
export default function KeyPoints({ section, onChange }) {
    const [editing, setEditing] = useState(false);
    const { points } = section;

    function update(id, text) {
        onChange(points.map((point) => (point.id === id ? { ...point, text } : point)));
    }

    function finish() {
        // Empty key points are dropped when you're done.
        onChange(points.filter((point) => point.text.trim()));
        setEditing(false);
    }

    if (!editing) {
        return (
            <div>
                {points.length === 0 ? (
                    <p className="text-xs text-muted">No key points yet.</p>
                ) : (
                    <ul className="list-disc space-y-0.5 pl-5 text-xs text-ink">
                        {points.map((point) => (
                            <li key={point.id}>{point.text}</li>
                        ))}
                    </ul>
                )}
                <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="mt-2 text-xs font-semibold text-brand hover:underline"
                >
                    Edit key points
                </button>
            </div>
        );
    }

    return (
        <div>
            <ul className="space-y-1.5">
                {points.map((point, index) => (
                    <li key={point.id} className="flex items-center gap-2">
                        <input
                            autoFocus={index === points.length - 1 && !point.text}
                            value={point.text}
                            maxLength={80}
                            onChange={(event) => update(point.id, event.target.value)}
                            aria-label={`Key point ${index + 1}`}
                            className="h-8 flex-1 rounded-lg border border-field bg-white px-2.5 text-xs text-ink outline-none focus:border-brand"
                        />
                        <button
                            type="button"
                            aria-label={`Remove key point ${index + 1}`}
                            onClick={() => onChange(points.filter((item) => item.id !== point.id))}
                            className="grid size-7 place-items-center rounded-md text-muted hover:bg-canvas hover:text-danger"
                        >
                            <X aria-hidden="true" className="size-3.5" />
                        </button>
                    </li>
                ))}
            </ul>
            <div className="mt-2 flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => onChange([...points, { id: `point-new-${Date.now()}`, text: '' }])}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                    <Plus aria-hidden="true" className="size-3.5" />
                    Add key point
                </button>
                <button
                    type="button"
                    onClick={finish}
                    className="ml-auto text-xs font-semibold text-ink hover:underline"
                >
                    Done
                </button>
            </div>
        </div>
    );
}