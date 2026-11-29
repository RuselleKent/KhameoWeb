// FRONTEND ONLY: a group's logo, or the default mic badge when there is none. No backend calls.

import { Mic } from 'lucide-react';
import { cn } from '../../../lib/utils';

/**
 * Square group logo. `src` is an uploaded image (a URL); without it the default yellow mic badge shows.
 * Pass the size with className, e.g. <GroupLogo src={logoUrl} className="size-20 rounded-2xl" />.
 */
export default function GroupLogo({ src, className, iconClassName = 'size-1/2' }) {
    if (src) {
        return <img src={src} alt="" className={cn('shrink-0 object-cover', className)} />;
    }

    return (
        <span className={cn('grid shrink-0 place-items-center bg-[#F5B82E] text-ink', className)}>
            <Mic aria-hidden="true" className={iconClassName} />
        </span>
    );
}