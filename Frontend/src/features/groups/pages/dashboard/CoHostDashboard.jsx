// Overview (/groups/:groupId) for a Co-Host of a private group: what the Primary Host lets them do, their
// Units' numbers, what needs them, and the latest announcements. From getOverview() in overview.api.js.

import { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';
import { timeAgo } from '../../components/timeAgo';
import { getOverview } from '../../overview.api';

export default function CoHostDashboard() {
    const { group } = useOutletContext();
    const load = useCallback(() => getOverview(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);
    const base = `/groups/${group.id}`;

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the Overview">
            {data && (
                <div className="space-y-4">
                    <Panel title="Your permissions" subtitle="Set by the Primary Host. Ask them to change these.">
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {data.permissions.map((permission) => (
                                <li
                                    key={permission.label}
                                    className={cn(
                                        'rounded-full px-2.5 py-1 text-xs font-semibold',
                                        permission.allowed ? 'bg-success-soft text-success' : 'bg-canvas text-muted',
                                    )}
                                >
                                    {permission.allowed ? permission.label : `Not allowed · ${permission.label}`}
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <div className="grid grid-cols-4 gap-4">
                        {data.stats.map((stat) => (
                            <StatCard key={stat.label} {...stat} />
                        ))}
                    </div>

                    <div className="grid grid-cols-[1.6fr_1fr] items-start gap-4">
                        <Panel title="Needs your attention" subtitle="Only what your permissions allow.">
                            {data.attention.length > 0 ? (
                                <ul className="mt-3">
                                    {data.attention.map((item) => (
                                        <li
                                            key={item.id}
                                            className="grid grid-cols-[1fr_200px_auto] items-center gap-4 border-t border-divider py-3"
                                        >
                                            <span className="text-sm text-ink">{item.label}</span>
                                            <span className="text-xs text-muted">{item.status}</span>
                                            <Button to={`${base}/${item.to}`} variant="neutral" size="sm">
                                                {item.action}
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-3 text-sm text-muted">Nothing needs you right now.</p>
                            )}
                        </Panel>

                        <Panel title="Announcements" subtitle="Private group: announcements only.">
                            {data.announcements.length > 0 ? (
                                <ul className="mt-3 space-y-3">
                                    {data.announcements.map((announcement) => (
                                        <li key={announcement.id}>
                                            <p className="text-xs text-muted">
                                                {announcement.author} · {timeAgo(announcement.created_at)} · {announcement.audience}
                                            </p>
                                            <p className="mt-0.5 text-sm text-ink">{announcement.body}</p>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-3 text-sm text-muted">No announcements yet.</p>
                            )}
                            <Button to={`${base}/announcements`} variant="ghostBrand" size="sm" className="mt-4 bg-brand-soft">
                                {data.can_post ? 'Post an announcement' : 'Open announcements'}
                            </Button>
                        </Panel>
                    </div>
                </div>
            )}
        </PageState>
    );
}
