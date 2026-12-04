// FRONTEND ONLY: the pick-one and toggle pills on setup step 1 (duration, roles, audiences). No backend calls.

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '../../../../lib/utils';

/** A pill you can pick. `role="radio"` for pick-one rows; otherwise it toggles (aria-pressed). */
export function Chip({ selected, onClick, role, square = false, children }) {
    const state = role === 'radio' ? { role, 'aria-checked': selected } : { 'aria-pressed': selected };
    return (
        <button
            type="button"
            {...state}
            onClick={onClick}
            className={cn(
                'flex h-9 items-center gap-1.5 border px-4 text-xs font-semibold transition-colors',
                square ? 'rounded-xl' : 'rounded-full',
                selected
                    ? 'border-brand-dark bg-brand-dark text-white'
                    : 'border-line bg-white text-ink hover:bg-canvas',
            )}
        >
            {children}
        </button>
    );
}

/** "+ Add …" pill that turns into a small text box. Enter adds, Escape cancels. */
export function AddChip({ label, square = false, onAdd }) {
    const [editing, setEditing] = useState(false);
    const [text, setText] = useState('');
    const shape = square ? 'rounded-xl' : 'rounded-full';

    function finish(save) {
        const value = text.trim();
        if (save && value) onAdd(value);
        setText('');
        setEditing(false);
    }

    if (editing) {
        return (
            <input
                autoFocus
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') finish(true);
                    if (event.key === 'Escape') finish(false);
                }}
                onBlur={() => finish(true)}
                aria-label={label}
                placeholder={label.replace('Add ', 'New ')}
                maxLength={40}
                className={cn('h-9 w-44 border border-brand bg-white px-3 text-xs text-ink outline-none', shape)}
            />
        );
    }

    return (
        <button
            type="button"
            onClick={() => setEditing(true)}
            className={cn(
                'flex h-9 items-center gap-1 border border-dashed border-line px-4 text-xs font-semibold text-brand hover:bg-canvas',
                shape,
            )}
        >
            <Plus aria-hidden="true" className="size-3.5" />
            {label}
        </button>
    );
}