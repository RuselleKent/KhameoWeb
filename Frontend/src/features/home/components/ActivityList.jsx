// List view of "My activities and events": one row per upcoming item with its button.

import Button from '../../../components/ui/Button';
import Pill from '../../groups/components/Pill';
import { formatWhen } from '../dates';
import { statusOf } from '../eventStatus';

/** `events` are upcoming events, soonest first. */
export default function ActivityList({ events }) {
    if (events.length === 0) {
        return <p className="mt-3 border-t border-divider py-8 text-center text-sm text-muted">Nothing coming up.</p>;
    }

    return (
        <table className="mt-3 w-full text-left text-sm">
            <thead className="text-xs text-muted">
                <tr>
                    <th className="py-2 font-normal">Activity</th>
                    <th className="w-44 py-2 font-normal">Due</th>
                    <th className="w-56 py-2 font-normal">Where</th>
                    <th className="w-32 py-2 font-normal">Status</th>
                    <th className="w-24 py-2">
                        <span className="sr-only">Action</span>
                    </th>
                </tr>
            </thead>
            <tbody>
                {events.map((event) => {
                    const status = statusOf(event);
                    return (
                        <tr key={event.id} className="border-t border-divider">
                            <td className="py-3">
                                <p className="font-semibold text-ink">{event.title}</p>
                                <p className="text-xs text-muted">{event.detail}</p>
                            </td>
                            <td className="py-3 text-xs text-ink">{formatWhen(event.starts_at)}</td>
                            <td className="py-3 text-xs text-ink">{event.where}</td>
                            <td className="py-3">
                                <Pill tone={status.tone}>{status.label}</Pill>
                            </td>
                            <td className="py-3 text-right">
                                <Button to={event.url} size="sm" variant={status.primary ? 'primary' : 'neutral'}>
                                    {status.action}
                                </Button>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}