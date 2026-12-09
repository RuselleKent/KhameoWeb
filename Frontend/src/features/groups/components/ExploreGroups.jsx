// The Explore tab of the Groups page: public groups you can ask to join (getPublicGroups() in groups.api.js,
// docs/api-groups.md section 9). Search, a category filter, and four compact cards per row on desktop.

import { useState } from 'react';
import { Search } from 'lucide-react';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { cn } from '../../../lib/utils';
import useLoad from '../../settings/useLoad';
import { cancelJoinRequest, getPublicGroups } from '../groups.api';
import ExploreGroupCard from './ExploreGroupCard';
import RequestToJoinModal from './RequestToJoinModal';

export const CARD_GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

function matches(group, category, query) {
    const text = query.trim().toLowerCase();
    const passesCategory = category === 'all' || group.category === category;
    const passesQuery =
        !text || group.name.toLowerCase().includes(text) || group.tagline?.toLowerCase().includes(text);
    return passesCategory && passesQuery;
}

export default function ExploreGroups() {
    const explore = useLoad(getPublicGroups);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('all');
    const [requesting, setRequesting] = useState(null);
    const [withdrawing, setWithdrawing] = useState(null);
    const [busy, setBusy] = useState(false);
    const [withdrawError, setWithdrawError] = useState('');

    const groups = explore.data?.groups ?? [];
    const categories = explore.data?.categories ?? [];
    const visible = groups.filter((group) => matches(group, category, query));

    function setPending(groupId, pending) {
        explore.setData((data) => ({
            ...data,
            groups: data.groups.map((group) =>
                group.id === groupId ? { ...group, has_pending_request: pending } : group,
            ),
        }));
    }

    async function withdraw() {
        setBusy(true);
        setWithdrawError('');
        try {
            await cancelJoinRequest(withdrawing.id);
            setPending(withdrawing.id, false);
            setWithdrawing(null);
        } catch (error) {
            // 409: the host already decided. Reload so the card shows the truth.
            if (error.response?.status === 409) {
                setWithdrawing(null);
                explore.reload();
            } else {
                setWithdrawError('Couldn’t withdraw it right now. Try again.');
            }
        } finally {
            setBusy(false);
        }
    }

    return (
        <div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="relative flex-1">
                    <span className="sr-only">Search public groups</span>
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
                    />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search public groups"
                        className="h-12 w-full rounded-xl border border-divider bg-white pr-4 pl-11 text-sm text-ink outline-none placeholder:text-ink/40 focus:border-brand"
                    />
                </label>
            </div>

            {categories.length > 1 && (
                <div role="group" aria-label="Filter by category" className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
                    {['all', ...categories].map((item) => {
                        const selected = category === item;
                        return (
                            <button
                                key={item}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setCategory(item)}
                                className={cn(
                                    'h-8 shrink-0 rounded-full border px-3 text-xs whitespace-nowrap transition-colors',
                                    selected
                                        ? 'border-accent bg-accent-soft font-semibold text-accent'
                                        : 'border-divider bg-white text-muted hover:text-ink',
                                )}
                            >
                                {item === 'all' ? 'All categories' : item}
                            </button>
                        );
                    })}
                </div>
            )}

            {explore.loading ? (
                <div className={cn('mt-5', CARD_GRID)}>
                    {[1, 2, 3, 4].map((key) => (
                        <div
                            key={key}
                            role="status"
                            aria-label="Loading"
                            className="h-[260px] animate-pulse rounded-card bg-divider/60"
                        />
                    ))}
                </div>
            ) : explore.error ? (
                <div className="mt-5 rounded-card border border-divider bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">Couldn’t load public groups.</p>
                    <Button variant="secondary" size="sm" className="mt-4" onClick={explore.reload}>
                        Try again
                    </Button>
                </div>
            ) : groups.length === 0 ? (
                <div className="mt-5 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">No public groups to join yet</p>
                    <p className="mt-1 text-sm text-muted">Check back later, or ask a Host for an invite code.</p>
                </div>
            ) : visible.length > 0 ? (
                <div className={cn('mt-5', CARD_GRID)}>
                    {visible.map((group) => (
                        <ExploreGroupCard
                            key={group.id}
                            group={group}
                            onRequest={setRequesting}
                            onCancel={(item) => {
                                setWithdrawError('');
                                setWithdrawing(item);
                            }}
                        />
                    ))}
                </div>
            ) : (
                <div className="mt-5 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">No groups found</p>
                    <p className="mt-1 text-sm text-muted">Try another name, or pick All categories.</p>
                </div>
            )}

            <RequestToJoinModal
                group={requesting}
                onClose={() => setRequesting(null)}
                onSent={(group) => setPending(group.id, true)}
            />

            <ConfirmDialog
                open={Boolean(withdrawing)}
                title="Withdraw your request?"
                confirmLabel="Withdraw"
                loading={busy}
                loadingText="Withdrawing…"
                onConfirm={withdraw}
                onCancel={() => setWithdrawing(null)}
            >
                {withdrawing?.primary_host} won’t see your request to join {withdrawing?.name} anymore. You can ask
                again later.
                {withdrawError && <span className="mt-2 block text-danger">{withdrawError}</span>}
            </ConfirmDialog>
        </div>
    );
}
