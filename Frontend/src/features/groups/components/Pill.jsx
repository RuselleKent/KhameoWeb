// FRONTEND ONLY: small coloured label. No backend calls.

import { cn } from '../../../lib/utils';

const TONES = {
    neutral: 'bg-canvas text-muted',
    success: 'bg-success-soft text-success',
    warning: 'bg-accent-soft text-[#B84A0F]',
    danger: 'bg-[#FBE4E2] text-danger',
    info: 'bg-[#E6ECFA] text-[#3756A6]',
    solid: 'bg-brand text-white',
};

/** <Pill tone="success">Published</Pill> */
export default function Pill({ tone = 'neutral', className, children }) {
    return (
        <span
            className={cn(
                'inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
                TONES[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}