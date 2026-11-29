// FRONTEND ONLY: pop-up window. No backend calls.

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../../lib/utils';

/**
 * Uses the native <dialog>: focus stays inside, Esc closes it, and focus returns to the opener.
 * Clicking the dark backdrop also closes it.
 *
 * <Modal open={open} onClose={() => setOpen(false)} label="Solution pitch">...</Modal>
 */
export default function Modal({ open, onClose, label, className, children }) {
    const ref = useRef(null);

    useEffect(() => {
        const dialog = ref.current;
        if (open && !dialog.open) dialog.showModal();
        else if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            aria-label={label}
            // Esc: let the parent close it, so `open` stays the single source of truth.
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            // A click on the <dialog> itself (not its content) is a click on the backdrop.
            onClick={(event) => event.target === event.currentTarget && onClose()}
            className={cn(
                'm-auto w-[calc(100%-32px)] max-w-[480px] rounded-card bg-white p-0 text-ink shadow-xl backdrop:bg-ink/40',
                className,
            )}
        >
            <div className="relative p-5">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="absolute top-4 right-4 grid size-8 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
                >
                    <X aria-hidden="true" className="size-4" />
                </button>
                {open && children}
            </div>
        </dialog>
    );
}