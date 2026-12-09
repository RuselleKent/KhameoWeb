// Announcements (/groups/:groupId/announcements) for a Member or a Coach of a private group: read only.
// From getAnnouncements() in announcements.api.js; opening it marks them as seen.

import { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import useLoad from '../../../settings/useLoad';
import { getAnnouncements } from '../../announcements.api';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { timeAgo } from '../../components/timeAgo';

/** Read-only announcements. In a private group only the Primary Host and Co-Hosts post. */
export default function UnitAnnouncements() {
    const { group } = useOutletContext();
    const load = useCallback(() => getAnnouncements(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the announcements">
            {data && (
                <div className="grid grid-cols-[1fr_320px] items-start gap-4">
                    <Panel title="Announcements" subtitle="Read only. Hosts post here.">
                        {data.announcements.length > 0 ? (
                            <ul className="mt-3 space-y-4">
                                {data.announcements.map((item) => (
                                    <li key={item.id}>
                                        <p className="flex items-center gap-2 text-xs text-muted">
                                            {item.author.name}
                                            {item.author.role && ` (${item.author.role})`} · {timeAgo(item.created_at)} ·{' '}
                                            {item.audience}
                                            {item.pinned && <Pill tone="success">Pinned</Pill>}
                                        </p>
                                        <p className="mt-0.5 text-sm whitespace-pre-line text-ink">{item.body}</p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-3 text-sm text-muted">No announcements yet.</p>
                        )}
                    </Panel>
                    <Panel title="Private group" subtitle="Only the Primary Host and Co-Hosts can post. Everyone else reads." />
                </div>
            )}
        </PageState>
    );
}
