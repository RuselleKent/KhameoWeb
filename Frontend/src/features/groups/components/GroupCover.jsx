// A group's cover: its uploaded photo (`src`), or decorative cover art when it has none.

import { MessagesSquare, Mic } from 'lucide-react';
import { cn } from '../../../lib/utils';

// School groups get the teal cover, community groups the navy one with a mic.
const TONES = {
    teal: {
        background: 'from-[#052B29] to-brand-dark',
        shape: 'bg-brand',
        Icon: MessagesSquare,
    },
    navy: {
        background: 'from-[#0E1A30] to-[#1F3256]',
        shape: 'bg-[#2E4A7A]',
        Icon: Mic,
    },
};

/**
 * Pass a height class, e.g. <GroupCover src={group.coverUrl} className="h-24" tone="navy" />.
 * `children` sit on top of it (e.g. a "Private group" label).
 * `compact` scales the art down for short covers on cards (h-16 or so), so the icon isn't cut off.
 */
export default function GroupCover({ src, tone = 'teal', compact = false, className, children }) {
    const { background, shape, Icon } = TONES[tone] ?? TONES.teal;

    if (src) {
        return (
            <div className={cn('relative overflow-hidden bg-brand-dark', className)}>
                <img src={src} alt="" className="absolute inset-0 size-full object-cover" />
                {children}
            </div>
        );
    }

    return (
        <div className={cn('relative overflow-hidden bg-linear-to-r', background, className)}>
            <span
                aria-hidden="true"
                className={cn(
                    'absolute rounded-full opacity-60',
                    compact ? '-right-6 -bottom-16 size-32' : '-right-10 -bottom-24 size-72',
                    shape,
                )}
            />
            <span
                aria-hidden="true"
                className={cn(
                    'absolute rounded-full opacity-30',
                    compact ? 'right-20 -bottom-20 size-28' : 'right-40 -bottom-32 size-64',
                    shape,
                )}
            />
            <Icon
                aria-hidden="true"
                className={cn(
                    'absolute text-mint-light/50',
                    compact ? 'top-1/2 right-5 size-7 -translate-y-1/2' : 'top-4 right-10 size-14',
                )}
                strokeWidth={1.5}
            />
            {children}
        </div>
    );
}
