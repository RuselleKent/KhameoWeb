// FRONTEND ONLY: no backend calls. The top of the screens after recording: breadcrumb, title, one line about the
// recording, a status pill, and buttons on the right.

import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../../lib/utils';

const TONES = {
    success: 'bg-success-soft text-success',
    warning: 'bg-accent-soft text-[#B84A0F]',
    danger: 'bg-[#FBE4E2] text-danger',
};

/**
 * <PageHead crumbs={[{ label: 'Solo Practice', to: '/practice' }, { label: 'Review' }]} title="Recording saved"
 *           subtitle="…" status={{ tone: 'success', icon: Check, label: 'Saved' }} actions={<Button …/>} />
 */
export default function PageHead({ crumbs = [], title, subtitle, status, actions }) {
    const StatusIcon = status?.icon;
    return (
        <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
                {crumbs.length > 0 && (
                    <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
                        {crumbs.map((crumb, index) => (
                            <Fragment key={index}>
                                {index > 0 && <span aria-hidden="true"> / </span>}
                                {crumb.to ? (
                                    <Link to={crumb.to} className="hover:text-ink hover:underline">
                                        {crumb.label}
                                    </Link>
                                ) : (
                                    <span aria-current={index === crumbs.length - 1 ? 'page' : undefined}>{crumb.label}</span>
                                )}
                            </Fragment>
                        ))}
                    </nav>
                )}
                <h1 className="mt-2 text-[32px] leading-tight tracking-[-0.02em] text-ink">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
                {status && (
                    <span
                        className={cn(
                            'mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
                            TONES[status.tone],
                        )}
                    >
                        {StatusIcon && <StatusIcon aria-hidden="true" className="size-3.5" />}
                        {status.label}
                    </span>
                )}
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
        </header>
    );
}
