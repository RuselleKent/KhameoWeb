// FRONTEND ONLY: decorative cover art. No backend calls.

import { MessagesSquare } from 'lucide-react';
import { cn } from '../../../lib/utils';

/**
 * Dark teal cover with soft shapes, used until groups can upload a cover photo.
 * Pass a height class, e.g. <GroupCover className="h-24" />.
 */
export default function GroupCover({ className, children }) {
    return (
        <div className={cn('relative overflow-hidden bg-linear-to-r from-[#052B29] to-brand-dark', className)}>
            <span aria-hidden="true" className="absolute -right-10 -bottom-24 size-72 rounded-full bg-brand/60" />
            <span aria-hidden="true" className="absolute right-40 -bottom-32 size-64 rounded-full bg-brand/30" />
            <MessagesSquare
                aria-hidden="true"
                className="absolute top-4 right-10 size-14 text-mint-light/50"
                strokeWidth={1.5}
            />
            {children}
        </div>
    );
}