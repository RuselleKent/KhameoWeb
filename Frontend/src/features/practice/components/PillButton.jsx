// FRONTEND ONLY: the small rounded buttons on Solo Practice (Resume, Retry evaluation, View report, Delete,
// a template's Start or Use). No backend calls.

import { Link } from 'react-router-dom';
import { cn } from '../../../lib/utils';

const base =
    'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
    'disabled:pointer-events-none disabled:opacity-50';

const tones = {
    neutral: 'border border-line bg-white text-ink hover:bg-canvas',
    primary: 'bg-brand text-white hover:bg-brand-dark',
    danger: 'border border-danger/30 bg-white text-danger hover:bg-[#FBE4E2]',
};

const sizes = { sm: 'h-8 px-3.5 text-xs', md: 'h-9 px-4 text-sm' };

/**
 * `to` renders a react-router <Link>; otherwise a <button type="button">.
 *
 * <PillButton to="/practice/new/setup?template=template-1" tone="primary">Start</PillButton>
 * <PillButton tone="danger" size="md" onClick={discard}>Discard</PillButton>
 */
export default function PillButton({ to, tone = 'neutral', size = 'sm', className, children, ...props }) {
    const classes = cn(base, tones[tone], sizes[size], className);
    if (to) {
        return (
            <Link to={to} className={classes} {...props}>
                {children}
            </Link>
        );
    }
    return (
        <button type="button" className={classes} {...props}>
            {children}
        </button>
    );
}
