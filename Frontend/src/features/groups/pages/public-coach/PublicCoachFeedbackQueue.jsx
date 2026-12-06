// The Feedback queue (/groups/:groupId, first tab) for the Coach of a public group: pick one of your activities
// (?activity=), then listen to each submission and write text feedback (no scores). From getFeedbackQueue() and
// giveFeedback() in public.api.js (docs/api-public-groups.md section 7).

import { useCallback, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { getFieldErrors } from '../../../../lib/apiErrors';
import { formatShortDay } from '../../../home/dates';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import AudioClip from '../../components/AudioClip';
import Modal from '../../components/Modal';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';
import { formatSeconds } from '../../components/timeAgo';
import { getFeedbackQueue, giveFeedback } from '../../public.api';

export default function PublicCoachFeedbackQueue() {
    const { group } = useOutletContext();
    const [params, setParams] = useSearchParams();
    const activityId = params.get('activity');
    const load = useCallback(() => getFeedbackQueue(group.id, activityId), [group.id, activityId]);
    const { data, setData, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the Feedback queue">
            {data && (
                <QueueView
                    group={group}
                    data={data}
                    setData={setData}
                    onChoose={(id) => setParams({ activity: String(id) }, { replace: true })}
                />
            )}
        </PageState>
    );
}

function QueueView({ group, data, setData, onChoose }) {
    const [openId, setOpenId] = useState(null);
    const activity = data.activity;
    const summary = data.activities.find((item) => item.id === activity?.id);
    const rows = data.rows;
    const openRow = rows.find((row) => row.id === openId);
    const needsFeedback = rows.filter((row) => !row.feedback_at).length;
    // The first one still waiting gets the main button and a highlight.
    const nextId = rows.find((row) => !row.feedback_at)?.id;

    const stats = [
        { label: 'Needs feedback', value: needsFeedback, note: activity?.title ?? 'No activity yet', highlight: needsFeedback > 0 },
        {
            label: 'Submissions',
            value: summary ? `${summary.submitted} of ${summary.taken} slots` : '—',
            note: summary ? `${summary.slot_count} slots in total` : '',
        },
        { label: 'Feedback given', value: data.given_total, note: 'By you, all activities' },
        { label: 'Your activities', value: data.activities.length, note: 'Live in this group' },
    ];

    function saved(result) {
        setData((current) => ({
            ...current,
            given_total: current.rows.find((row) => row.id === result.id)?.feedback_at ? current.given_total : current.given_total + 1,
            rows: current.rows.map((row) => (row.id === result.id ? { ...row, ...result } : row)),
            activities: current.activities.map((item) =>
                item.id === activity.id ? { ...item, to_give: Math.max(0, item.to_give - 1) } : item,
            ),
        }));
        setOpenId(null);
    }

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
                {stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                Public groups aren’t graded. Listen to each submission and leave feedback. Only the member who submitted can
                read it.
            </p>

            {data.activities.length > 1 && (
                <div role="group" aria-label="Activity" className="flex flex-wrap gap-2">
                    {data.activities.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            aria-pressed={item.id === activity?.id}
                            onClick={() => onChoose(item.id)}
                            className={cn(
                                'h-8 rounded-full px-3 text-xs font-semibold transition-colors',
                                item.id === activity?.id ? 'bg-brand text-white' : 'bg-white text-ink hover:bg-divider',
                            )}
                        >
                            {item.title}
                            {item.to_give > 0 && ` · ${item.to_give} to give`}
                        </button>
                    ))}
                </div>
            )}

            <Panel title={activity ? `${activity.title} · submissions` : 'Submissions'}>
                {rows.length === 0 ? (
                    <p className="mt-3 border-t border-divider py-8 text-center text-sm text-muted">
                        {activity
                            ? 'No submissions yet. They show up here as members record.'
                            : 'Once one of your activities is published and members submit, they show up here.'}
                    </p>
                ) : (
                    <table className="mt-3 w-full text-left text-sm">
                        <thead className="text-xs text-muted">
                            <tr className="border-t border-divider">
                                <th className="w-16 py-2.5 font-normal">Slot</th>
                                <th className="py-2.5 font-normal">Member</th>
                                <th className="w-28 py-2.5 font-normal">Submitted</th>
                                <th className="w-24 py-2.5 font-normal">Length</th>
                                <th className="w-36 py-2.5 font-normal">Status</th>
                                <th className="w-32 py-2.5">
                                    <span className="sr-only">Action</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.id} className={cn('border-t border-divider', row.id === nextId && 'bg-accent-soft')}>
                                    <td className="py-3 pl-2 text-xs text-muted">{row.slot ? `#${row.slot}` : '—'}</td>
                                    <td className="py-3 text-ink">{row.member}</td>
                                    <td className="py-3 text-xs text-ink">{formatShortDay(row.submitted_at)}</td>
                                    <td className="py-3 text-xs text-ink">{formatSeconds(row.duration_seconds)}</td>
                                    <td className={cn('py-3 text-xs', row.feedback_at ? 'text-success' : 'text-[#B84A0F]')}>
                                        {row.feedback_at ? 'Feedback given' : 'Needs feedback'}
                                    </td>
                                    <td className="py-3 pr-2 text-right">
                                        <Button size="sm" variant={row.id === nextId ? 'primary' : 'neutral'} onClick={() => setOpenId(row.id)}>
                                            {row.feedback_at ? 'View' : 'Give feedback'}
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Panel>

            <Modal
                open={Boolean(openRow)}
                onClose={() => setOpenId(null)}
                label={openRow ? `Feedback for ${openRow.member}` : 'Feedback'}
                className="max-w-[520px]"
            >
                {openRow && (
                    <FeedbackForm
                        key={openRow.id}
                        groupId={group.id}
                        row={openRow}
                        activityTitle={activity.title}
                        maxLength={data.max_length}
                        onCancel={() => setOpenId(null)}
                        onSaved={saved}
                    />
                )}
            </Modal>
        </div>
    );
}

/** Listen to one submission and write the feedback (or change what you wrote). */
function FeedbackForm({ groupId, row, activityTitle, maxLength, onCancel, onSaved }) {
    const [text, setText] = useState(row.feedback ?? '');
    const [editing, setEditing] = useState(!row.feedback_at);
    const [playing, setPlaying] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');

    async function send(event) {
        event.preventDefault();
        if (!text.trim()) return;
        setSending(true);
        setError('');
        try {
            onSaved(await giveFeedback(groupId, row.id, text.trim()));
        } catch (failure) {
            setError(getFieldErrors(failure).text ?? 'Couldn’t send it. Try again.');
            setSending(false);
        }
    }

    return (
        <form onSubmit={send}>
            <p className="pr-8 text-xs text-muted">
                {activityTitle} · {row.slot ? `Slot #${row.slot} · ` : ''}submitted {formatShortDay(row.submitted_at)}
            </p>
            <h2 className="mt-1 text-lg leading-tight text-ink">{row.member}</h2>
            {row.prompt && <p className="mt-2 text-xs text-ink italic">“{row.prompt}”</p>}

            <AudioClip
                duration={formatSeconds(row.duration_seconds)}
                seed={row.member}
                playing={playing}
                onPlay={() => setPlaying((value) => !value)}
                label={`${row.member}'s recording`}
                className="mt-3"
            />

            {!editing ? (
                <div className="mt-4">
                    <p className="text-xs font-semibold text-ink">Your feedback</p>
                    <p className="mt-1 rounded-xl bg-canvas px-3 py-2.5 text-sm whitespace-pre-line text-ink">{row.feedback}</p>
                    <p className="mt-2 text-xs text-muted">Only {row.member} can read this.</p>
                    <div className="mt-5 flex justify-end gap-2">
                        <Button variant="neutral" size="sm" onClick={() => setEditing(true)}>
                            Edit
                        </Button>
                        <Button variant="neutral" size="sm" onClick={onCancel}>
                            Close
                        </Button>
                    </div>
                </div>
            ) : (
                <>
                    <label className="mt-4 block">
                        <span className="flex justify-between text-xs font-semibold text-ink">
                            Your feedback
                            <span className="font-normal text-muted tabular-nums">
                                {text.length} / {maxLength}
                            </span>
                        </span>
                        <textarea
                            value={text}
                            maxLength={maxLength}
                            rows={5}
                            onChange={(event) => setText(event.target.value)}
                            placeholder="What worked, and one thing to try next time."
                            className="mt-2 w-full resize-none rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand"
                        />
                    </label>
                    <p className="mt-1 text-xs text-muted">Private to {row.member}. No scores in public groups.</p>
                    {error && <p className="mt-2 text-xs text-danger">{error}</p>}
                    <div className="mt-5 flex justify-end gap-2">
                        <Button variant="neutral" size="sm" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={!text.trim()} loading={sending} loadingText="Sending…">
                            Send feedback
                        </Button>
                    </div>
                </>
            )}
        </form>
    );
}
