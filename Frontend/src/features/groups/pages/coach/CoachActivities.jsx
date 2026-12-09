// FRONTEND ONLY: Activities page for a Coach (/groups/:groupId/activities). Sample data is at the bottom. No backend calls.

import { useState } from 'react';
import { useParams } from 'react-router-dom';
import ActivityCard from '../../components/ActivityCard';
import StatCard from '../../components/StatCard';
import CoachActivityModal from './CoachActivityModal';

/**
 * Activities in the Coach's assigned Units: what's open, what needs review, and what they created.
 * "Edit" / "View" open the activity's details in a modal (only activities with `details` have one).
 */
export default function CoachActivities() {
    const { groupId } = useParams();
    const [openActivity, setOpenActivity] = useState(null);

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
                {SAMPLE_STATS.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-4 gap-4">
                {SAMPLE_ACTIVITIES.map((activity) => (
                    <ActivityCard
                        key={activity.id}
                        activity={activity}
                        onOpen={activity.details ? () => setOpenActivity(activity) : undefined}
                    />
                ))}
            </div>

            <CoachActivityModal
                activity={openActivity}
                onClose={() => setOpenActivity(null)}
                reviewQueueTo={`/groups/${groupId}`}
            />
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_STATS = [
    { label: 'Open activities', value: 2, note: 'You · your Co-Host can also evaluate' },
    { label: 'To review', value: 7, note: 'Across 3 activities' },
    { label: 'Scheduled', value: 1, note: 'Panel Q&A round' },
    { label: 'Created by you', value: 2, note: 'Of 4 activities' },
];

// Same shape as ActivityCard expects: state, type, date, title, subtitle, done/total, progressText.
// `details` is what the modal shows. The Published one has none yet (no design), so its View does nothing.
const SAMPLE_ACTIVITIES = [
    {
        id: 1,
        state: 'scheduled',
        type: 'Guided · Memorized',
        date: 'Opens Nov 9, 7:00 AM · locks Nov 13, 11:59 PM',
        title: 'Persuasive speech · Round 2',
        subtitle: 'BSIT 4-A · Officers',
        done: 0,
        total: 22,
        progressText: 'Not open yet · 22 members',
        details: {
            summary: 'BSIT 4-A · 12 members · Approved by Co-Host Alex Reyes',
            boxes: [
                { label: 'Opens', value: 'Nov 9 · 7:00 AM' },
                { label: 'Locks', value: 'Nov 13 · 11:59 PM' },
                { label: 'Evaluator', value: 'You' },
            ],
            note:
                'This activity is approved and scheduled. The release date and deadline are set by your Co-Host ' +
                'or the Primary Host. Ask them if something needs to change.',
        },
    },
    {
        id: 2,
        state: 'locked',
        type: 'Guided · Visual',
        date: 'Closed Oct 28',
        title: 'Solution pitch',
        subtitle: 'BSIT 4-A · 3 waiting for you',
        done: 8,
        total: 11,
        progressText: '8 of 11 finalized',
        details: {
            summary: 'BSIT 4-A · Closed Oct 28, 11:59 PM · Evaluator: Coach Rina · your Co-Host can also evaluate',
            boxes: [
                { label: 'Submitted', value: '12 of 12' },
                { label: 'Grades submitted', value: '11 of 12' },
                { label: 'Unit average', value: '82.5' },
            ],
            note:
                'Locked at the deadline. No new or late submissions. 11 of 12 grades submitted. Results can be ' +
                'published only after all 12 grades are submitted by the Coach, Co-Host or Primary Host.',
            columns: ['Member', 'AI draft', 'Final', 'Status'],
            members: [
                { name: 'Maya Santos', cells: ['88', '90', 'Grade submitted'] },
                { name: 'Leo Tan', cells: ['84', '86', 'Grade submitted'] },
                { name: 'Jane Cruz', cells: ['80', '81', 'Grade submitted'] },
                { name: 'Paolo Reyes', cells: ['74', '—', 'Not graded'] },
            ],
        },
    },
    {
        id: 3,
        state: 'open',
        type: 'Guided · Memorized',
        date: 'Due Oct 29',
        title: 'Persuasive outline',
        subtitle: 'BSIT 4-A · Officers',
        done: 14,
        total: 18,
        progressText: '14 of 18 submitted',
        details: {
            summary: 'BSIT 4-A · Due Oct 28, 11:59 PM · Evaluator: Coach Rina',
            boxes: [
                { label: 'Submitted', value: '9 of 12' },
                { label: 'Not yet', value: '3' },
                { label: 'Time left', value: '2 days 6 h' },
            ],
            notYet: 3,
            note: 'Members can still submit until the deadline. After it passes, the activity locks automatically.',
            columns: ['Member', 'Status', 'Submitted'],
            members: [
                { name: 'Maya Santos', cells: ['Submitted', 'Oct 25, 8:14 PM'] },
                { name: 'Jane Cruz', cells: ['Submitted', 'Oct 26, 9:02 AM'] },
                { name: 'Kris Lim', cells: ['In progress', '—'] },
                { name: 'Joel Ramos', cells: ['Not started', '—'] },
            ],
        },
    },
    {
        id: 4,
        state: 'open',
        type: 'Practice question',
        date: 'Due Nov 4',
        title: 'Practice question round',
        subtitle: 'All your Units',
        done: 4,
        total: 18,
        progressText: '4 of 18 submitted',
        details: {
            summary: 'All your Units · Due Nov 4, 11:59 PM · Evaluator: You',
            boxes: [
                { label: 'Submitted', value: '4 of 18' },
                { label: 'Not yet', value: '14' },
                { label: 'Time left', value: '6 days' },
            ],
            notYet: 14,
            note: 'Members can still submit until the deadline. After it passes, the activity locks automatically.',
            columns: ['Member', 'Status', 'Submitted'],
            members: [
                { name: 'Leo Tan', cells: ['Submitted', 'Oct 27, 4:40 PM'] },
                { name: 'Dana Lee', cells: ['Submitted', 'Oct 28, 10:15 AM'] },
                { name: 'Ella Ramos', cells: ['In progress', '—'] },
                { name: 'Sam Ortega', cells: ['Not started', '—'] },
            ],
        },
    },
    {
        id: 5,
        state: 'published',
        type: 'Guided · Visual',
        date: 'Oct 23',
        title: 'Informative speech',
        subtitle: 'Results published by the Primary Host',
        done: 18,
        total: 18,
        progressText: '13 of 18 · results out',
    },
];