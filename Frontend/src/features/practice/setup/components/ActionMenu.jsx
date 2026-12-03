// FRONTEND ONLY: a small "⋮" menu (used on each slide in the section editor). No backend calls.

import { useEffect, useRef, useState } from 'react';
import { EllipsisVertical } from 'lucide-react';
import { cn } from '../../../../lib/utils';

/**
 * <ActionMenu label="Slide 3 actions" items={[
 *     { label: 'Move earlier', onSelect: … , disabled: true },
 *     { heading: 'Move to section' },
 *     { label: 'Delete slide', onSelect: …, danger: true },
 * ]} />
 * Closes on a pick, a click outside, or Escape. `className` places it (e.g. "absolute top-1 right-1");
 * without one it sits in the flow.
 */
export default function ActionMenu({ label, items, className }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        function closeOutside(event) {
            if (!ref.current?.contains(event.target)) setOpen(false);
        }
        document.addEventListener('pointerdown', closeOutside);
        return () => document.removeEventListener('pointerdown', closeOutside);
    }, [open]);

    return (
        <div
            ref={ref}
            className={className ?? 'relative'}
            onKeyDown={(event) => {
                if (event.key === 'Escape') setOpen(false);
            }}
        >
            <button
                type="button"
                aria-label={label}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className="grid size-6 place-items-center rounded-md bg-white/90 text-ink shadow-sm hover:bg-white"
            >
                <EllipsisVertical aria-hidden="true" className="size-3.5" />
            </button>
            {open && (
                <ul
                    role="menu"
                    aria-label={label}
                    className="absolute top-full right-0 z-20 mt-1 w-52 rounded-xl border border-divider bg-white py-1 shadow-lg"
                >
                    {items.map((item, index) =>
                        item.heading ? (
                            <li
                                key={`heading-${index}`}
                                role="presentation"
                                className="border-t border-divider px-3 pt-2 pb-1 text-[11px] font-semibold text-muted"
                            >
                                {item.heading}
                            </li>
                        ) : (
                            <li key={`${index}-${item.label}`} role="presentation">
                                <button
                                    type="button"
                                    role="menuitem"
                                    disabled={item.disabled}
                                    onClick={() => {
                                        setOpen(false);
                                        item.onSelect();
                                    }}
                                    className={cn(
                                        'block w-full px-3 py-1.5 text-left text-xs hover:bg-canvas disabled:opacity-40',
                                        item.danger ? 'text-danger' : 'text-ink',
                                    )}
                                >
                                    {item.label}
                                </button>
                            </li>
                        ),
                    )}
                </ul>
            )}
        </div>
    );
}