// FRONTEND ONLY: a panel that slides in from the right (used by the Template Library). No backend calls.

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../../lib/utils';

/**
 * Uses the native <dialog>: focus stays inside, Esc closes it, and focus returns to the opener.
 * Clicking the dark area on the left also closes it. The content is only mounted while open.
 *
 * <SidePanel open={open} onClose={close} label="Template Library">…</SidePanel>
 */
export default function SidePanel({ open, onClose, label, className, children }) {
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
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => event.target === event.currentTarget && onClose()}
            className={cn(
                'm-0 ml-auto h-dvh max-h-dvh w-[560px] max-w-[92vw] bg-canvas p-0 text-ink shadow-xl backdrop:bg-ink/40',
                'translate-x-0 transition-transform duration-200 starting:translate-x-full',
                className,
            )}
        >
            {open && (
                <div className="relative flex h-full flex-col">
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="absolute top-6 right-5 grid size-9 place-items-center rounded-lg text-muted hover:bg-white hover:text-ink"
                    >
                        <X aria-hidden="true" className="size-5" />
                    </button>
                    {children}
                </div>
            )}
        </dialog>
    );
}