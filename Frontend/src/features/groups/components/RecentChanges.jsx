// FRONTEND ONLY: latest changes in the group. No backend calls.

import { Link } from 'react-router-dom';

/** "Recent changes" list: what happened, and when. */
export default function RecentChanges({ changes, historyTo }) {
    return (
        <section className="rounded-card border border-divider bg-white p-4">
            <h2 className="text-base text-ink">Recent changes</h2>
            <p className="mt-1 text-xs text-muted">Recorded with actor and time.</p>
            <Link to={historyTo} className="mt-1 inline-block text-xs font-semibold text-[#B84A0F] underline">
                Open full history →
            </Link>

            <ul className="mt-3">
                {changes.map((change) => (
                    <li
                        key={change.id}
                        className="flex items-center justify-between gap-4 border-b border-divider py-2.5 text-xs last:border-b-0"
                    >
                        <span className="text-ink">{change.text}</span>
                        <span className="shrink-0 text-muted">{change.when}</span>
                    </li>
                ))}
            </ul>
        </section>
    );
}