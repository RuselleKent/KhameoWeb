// FRONTEND ONLY: Feedback queue for the Coach of a public group (/groups/:groupId, first tab).
// Shows one activity's submissions; `?activity=<id>` picks which one (Storytelling Night by default).
// Sample data is at the bottom. Feedback only lives on this screen. No backend calls.
// BACKEND: load the activity's submissions (same shape as SAMPLE_QUEUES) and send feedback as
// { submissionId, text }. Public groups have no scores: feedback is text only and private to the member.

import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import AudioClip from '../../components/AudioClip';
import Modal from '../../components/Modal';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';

const FEEDBACK_LIMIT = 1000;
const DEFAULT_ACTIVITY = 'storytelling-night';

/** Stats, a short note, and the submissions of one activity with "Give feedback" / "View". */
export default function PublicCoachFeedbackQueue() {
    const [searchParams] = useSearchParams();
    const activityId = searchParams.get('activity') ?? DEFAULT_ACTIVITY;
    const queue = SAMPLE_QUEUES[activityId] ?? SAMPLE_QUEUES[DEFAULT_ACTIVITY];

    // FRONTEND ONLY: feedback written on this screen, by submission id. BACKEND: comes with each submission.
    const [written, setWritten] = useState({});
    const [openId, setOpenId] = useState(null);

    const rows = queue.submissions.map((row) => (written[row.id] ? { ...row, feedback: written[row.id] } : row));
    const needsFeedback = rows.filter((row) => !row.feedback).length;
    const givenHere = rows.filter((row) => row.feedback).length;
    const reactions = rows.reduce((total, row) => total + row.claps, 0);
    const openRow = rows.find((row) => row.id === openId);
    // The first one still waiting gets the main button and a highlight.
    const nextId = rows.find((row) => !row.feedback)?.id;

    const stats = [
        { label: 'Needs feedback', value: needsFeedback, note: queue.title, highlight: needsFeedback > 0 },
        { label: 'Submissions', value: `${queue.submitted} of ${queue.slots} slots`, note: queue.slotNote },
        { label: 'Feedback given', value: SAMPLE_EARLIER_FEEDBACK + givenHere, note: 'By you' },
        { label: 'Reactions', value: reactions, note: 'From members' },
    ];

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
                {stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                Public groups aren't graded. Listen to each submission and leave feedback. Only members who held a slot
                can submit.
            </p>

            <Panel title={`${queue.title} · submissions`}>
                {rows.length === 0 ? (
                    <p className="mt-3 border-t border-divider py-8 text-center text-sm text-muted">
                        No submissions yet. They show up here as members record.
                    </p>
                ) : (
                    <table className="mt-3 w-full text-left text-sm">
                        <thead className="text-xs text-muted">
                            <tr className="border-t border-divider">
                                <th className="w-16 py-2.5 font-normal">Slot</th>
                                <th className="py-2.5 font-normal">Member</th>
                                <th className="w-28 py-2.5 font-normal">Submitted</th>
                                <th className="w-24 py-2.5 font-normal">Claps</th>
                                <th className="w-24 py-2.5 font-normal">Listens</th>
                                <th className="w-36 py-2.5 font-normal">Status</th>
                                <th className="w-32 py-2.5">
                                    <span className="sr-only">Action</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr
                                    key={row.id}
                                    className={cn('border-t border-divider', row.id === nextId && 'bg-accent-soft')}
                                >
                                    <td className="py-3 pl-2 text-xs text-muted">#{row.slot}</td>
                                    <td className="py-3 text-ink">{row.member}</td>
                                    <td className="py-3 text-xs text-ink">{row.submitted}</td>
                                    <td className="py-3 text-xs text-ink">{row.claps}</td>
                                    <td className="py-3 text-xs text-ink">{row.listens}</td>
                                    <td
                                        className={cn('py-3 text-xs', row.feedback ? 'text-success' : 'text-[#B84A0F]')}
                                    >
                                        {row.feedback ? 'Feedback given' : 'Needs feedback'}
                                    </td>
                                    <td className="py-3 pr-2 text-right">
                                        <Button
                                            size="sm"
                                            variant={row.id === nextId ? 'primary' : 'neutral'}
                                            onClick={() => setOpenId(row.id)}
                                        >
                                            {row.feedback ? 'View' : 'Give feedback'}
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
                        row={openRow}
                        activityTitle={queue.title}
                        prompt={queue.prompt}
                        onCancel={() => setOpenId(null)}
                        onSend={(text) => {
                            setWritten((current) => ({ ...current, [openRow.id]: text }));
                            setOpenId(null);
                        }}
                    />
                )}
            </Modal>
        </div>
    );
}

/**
 * Listen to one submission and write (or read back) the feedback.
 * Feedback already given is shown read-only.
 */
function FeedbackForm({ row, activityTitle, prompt, onCancel, onSend }) {
    const [text, setText] = useState('');
    const [playing, setPlaying] = useState(false);
    const done = Boolean(row.feedback);

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                if (text.trim()) onSend(text.trim());
            }}
        >
            <p className="pr-8 text-xs text-muted">
                {activityTitle} · Slot #{row.slot} · submitted {row.submitted}
            </p>
            <h2 className="mt-1 text-lg leading-tight text-ink">{row.member}</h2>
            <p className="mt-2 text-xs text-ink italic">{prompt}</p>

            <AudioClip
                duration={row.duration}
                seed={row.member}
                playing={playing}
                onPlay={() => setPlaying((value) => !value)}
                label={`${row.member}'s recording`}
                className="mt-3"
            />

            {done ? (
                <div className="mt-4">
                    <p className="text-xs font-semibold text-ink">Your feedback</p>
                    <p className="mt-1 rounded-xl bg-canvas px-3 py-2.5 text-sm whitespace-pre-line text-ink">
                        {row.feedback}
                    </p>
                    <p className="mt-2 text-xs text-muted">Only {row.member} can read this.</p>
                    <div className="mt-5 flex justify-end">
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
                                {text.length} / {FEEDBACK_LIMIT}
                            </span>
                        </span>
                        <textarea
                            value={text}
                            maxLength={FEEDBACK_LIMIT}
                            rows={5}
                            onChange={(event) => setText(event.target.value)}
                            placeholder="What worked, and one thing to try next time."
                            className="mt-2 w-full resize-none rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand"
                        />
                    </label>
                    <p className="mt-1 text-xs text-muted">Private to {row.member}. No scores in public groups.</p>
                    <div className="mt-5 flex justify-end gap-2">
                        <Button variant="neutral" size="sm" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={!text.trim()}>
                            Send feedback
                        </Button>
                    </div>
                </>
            )}
        </form>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page, keyed by activity id. Replace with the backend later.
// `feedback` is the Coach's text ('' = still needs feedback).
// ---------------------------------------------------------------------------

// Feedback this Coach gave on other activities (part of the "Feedback given" stat).
const SAMPLE_EARLIER_FEEDBACK = 3;

const SAMPLE_QUEUES = {
    'storytelling-night': {
        title: 'Storytelling Night',
        prompt: '“A small habit that changed your week.” Tell it as a story in up to 5 minutes.',
        slots: 12,
        submitted: 10,
        slotNote: '1 draft · 1 no attempt',
        submissions: [
            {
                id: 'sub-7',
                slot: 7,
                member: 'Jane Cruz',
                submitted: 'Oct 28',
                duration: '4:20',
                claps: 37,
                listens: 8,
                feedback: '',
            },
            {
                id: 'sub-1',
                slot: 1,
                member: 'Lisa Gonzales',
                submitted: 'Oct 26',
                duration: '4:41',
                claps: 41,
                listens: 9,
                feedback: 'Lovely pacing in the opening. Try pausing before the reveal so it lands harder.',
            },
            {
                id: 'sub-2',
                slot: 2,
                member: 'Mark Lim',
                submitted: 'Oct 27',
                duration: '4:05',
                claps: 29,
                listens: 6,
                feedback: 'Clear story arc. Slow down a little in the middle; a few words ran together.',
            },
            {
                id: 'sub-3',
                slot: 3,
                member: 'Gab Alonzo',
                submitted: 'Oct 26',
                duration: '3:58',
                claps: 18,
                listens: 4,
                feedback: 'Great energy. End with one clear sentence about what changed for you.',
            },
            {
                id: 'sub-4',
                slot: 4,
                member: 'Rhea Santos',
                submitted: 'Oct 27',
                duration: '4:12',
                claps: 14,
                listens: 3,
                feedback: '',
            },
            {
                id: 'sub-5',
                slot: 5,
                member: 'Ivan Cruz',
                submitted: 'Oct 28',
                duration: '3:40',
                claps: 11,
                listens: 2,
                feedback: '',
            },
            {
                id: 'sub-6',
                slot: 6,
                member: 'Tess Navarro',
                submitted: 'Oct 28',
                duration: '4:55',
                claps: 9,
                listens: 2,
                feedback: '',
            },
        ],
    },
    'lightning-talks': {
        title: 'Lightning Talks',
        prompt: '“One idea you wish more people knew.” Make your point in 2 minutes.',
        slots: 20,
        submitted: 0,
        slotNote: '8 joined · none recorded yet',
        submissions: [],
    },
};