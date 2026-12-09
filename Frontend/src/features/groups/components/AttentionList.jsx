// FRONTEND ONLY: open items for the group's Hosts. No backend calls.

import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';

// Colour of the count pill.
const TONES = {
    warning: 'bg-accent-soft text-[#B84A0F]',
    danger: 'bg-[#FBE4E2] text-danger',
    success: 'bg-success-soft text-success',
};

/**
 * "Needs your attention" table: one row per open item, with a count pill
 * and an action button.
 */
export default function AttentionList({ items }) {
    return (
        <section className="rounded-card border border-divider bg-white p-4">
            <h2 className="text-base text-ink">Needs your attention</h2>
            <p className="mt-1 text-xs text-muted">Open items across members, Units, activities and announcements.</p>

            <table className="mt-4 w-full text-sm">
                <thead>
                    <tr className="border-b border-divider text-left text-xs text-muted">
                        <th className="py-2 font-normal">Item</th>
                        <th className="py-2 font-normal">Count</th>
                        <th className="py-2">
                            <span className="sr-only">Action</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {items.map((item) => (
                        <tr key={item.id} className="border-b border-divider last:border-b-0">
                            <td className="py-2.5 font-semibold text-ink">{item.label}</td>
                            <td className="py-2.5">
                                <span
                                    className={cn(
                                        'rounded-full px-2.5 py-1 text-xs font-semibold',
                                        TONES[item.tone],
                                    )}
                                >
                                    {item.count}
                                </span>
                            </td>
                            <td className="py-2.5 text-right">
                                {/* FRONTEND ONLY: the action screens aren't built yet. */}
                                <Button variant="neutral" size="sm">
                                    {item.action}
                                </Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}