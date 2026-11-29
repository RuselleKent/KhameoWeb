// FRONTEND ONLY: decorative cover art. No backend calls.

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
 * Cover with soft shapes, used until groups can upload a cover photo.
 * Pass a height class, e.g. <GroupCover className="h-24" tone="navy" />.
 */
export default function GroupCover({ tone = 'teal', className, children }) {
    const { background, shape, Icon } = TONES[tone] ?? TONES.teal;

    return (
        <div className={cn('relative overflow-hidden bg-linear-to-r', background, className)}>
            <span aria-hidden="true" className={cn('absolute -right-10 -bottom-24 size-72 rounded-full opacity-60', shape)} />
            <span aria-hidden="true" className={cn('absolute right-40 -bottom-32 size-64 rounded-full opacity-30', shape)} />
            <Icon aria-hidden="true" className="absolute top-4 right-10 size-14 text-mint-light/50" strokeWidth={1.5} />
            {children}
        </div>
    );
}