// FRONTEND ONLY: no backend yet. The "…" menu on a session: transcript, compare attempts, archive.

import { useEffect, useRef, useState } from 'react';
import { Ellipsis } from 'lucide-react';
import { Link } from 'react-router-dom';
import { compareUrl, transcriptUrl } from '../sessions';

/** `onArchive(session)` archives it (the page calls the API and reloads). */
export default function SessionMenu({ session, onArchive }) {
    const [open, setOpen] = useState(false);
    const menuRef = useRef(null);

    // Close on a click outside the menu or on Escape.
    useEffect(() => {
        if (!open) return undefined;
        function onPointerDown(event) {
            if (!menuRef.current.contains(event.target)) setOpen(false);
        }
        function onKeyDown(event) {
            if (event.key === 'Escape') setOpen(false);
        }
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    const itemClass = 'block w-full rounded-lg px-3 py-2 text-left text-xs text-ink hover:bg-canvas';

    return (
        <div ref={menuRef} className="relative">
            <button
                type="button"
                aria-label={`More for ${session.title}`}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className="grid size-7 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
            >
                <Ellipsis aria-hidden="true" className="size-4" />
            </button>
            {open && (
                <div
                    role="menu"
                    className="absolute top-full right-0 z-20 mt-1 w-44 rounded-xl border border-divider bg-white p-1 shadow-lg"
                >
                    <Link role="menuitem" to={transcriptUrl(session)} className={itemClass}>
                        Open transcript
                    </Link>
                    {session.attempts.length > 1 && (
                        <Link role="menuitem" to={compareUrl(session)} className={itemClass}>
                            Compare attempts
                        </Link>
                    )}
                    <button
                        type="button"
                        role="menuitem"
                        className={itemClass}
                        onClick={() => {
                            setOpen(false);
                            onArchive(session);
                        }}
                    >
                        Archive
                    </button>
                </div>
            )}
        </div>
    );
}