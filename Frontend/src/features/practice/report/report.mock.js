// FRONTEND ONLY: sample data for report.api.js while USE_MOCK is true. Laravel and the Brain make the real thing.
// The words, scores and times follow the Figma reports for "Thesis defense run-through" (one per delivery method).
// A report is built for whichever session you recorded: its own title, sections, slides, key points or questions,
// with these sample scores and feedback laid over them (the 1st section gets the 1st sample, and so on).

import { mockSessionOf } from '../live/live.api';

/** How long each evaluation step takes in the mock (seconds). */
export const STEP_SECONDS = { upload: 3, transcribe: 8, score: 7 };

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const PACE_TARGET = { min: 130, max: 160 };
const WEIGHTS = { content: 30, delivery: 25, structure: 30, engagement: 15 }; // Solo Practice defaults
const PILLAR_NAMES = { content: 'Content', delivery: 'Delivery', structure: 'Structure', engagement: 'Engagement' };

/** "2:05" → 125000 */
function ms(clock) {
    const [minutes, seconds] = clock.split(':').map(Number);
    return (minutes * 60 + seconds) * SECOND;
}

/** { content: [84, 'note'], … } → [{ id, name, score, note }] in the usual order. */
function pillars(scores) {
    return Object.keys(PILLAR_NAMES).map((id) => ({
        id,
        name: PILLAR_NAMES[id],
        score: scores[id][0],
        note: scores[id][1],
    }));
}

/** A transcript line. `at` is the time inside the section ("0:42"); the report turns it into session time. */
function line(at, text, extra = {}) {
    return { kind: 'speech', at, slide: null, text, marks: [], note: null, ...extra };
}

function pause(at, seconds, slide = null) {
    return { kind: 'pause', at, slide, seconds, text: '', marks: [], note: null };
}

// ---------------------------------------------------------------------------
// Visual outlines (Figma: Reports01, Reports per section, the 5 section reports)
// ---------------------------------------------------------------------------

const VISUAL = {
    plan: ['2:00', '3:00', '4:00', '4:00', '3:00'],
    headline: 'A strong opening and clear evidence. Tighten Methods and the close.',
    summary:
        'Your Introduction and Results carried the talk. Methods ran 40 seconds long and the Conclusion ended early without its takeaway: fix those two and the whole run lands inside your plan.',
    band: 'developing',
    pillars: {
        content: [78, 'Claims backed by your own numbers'],
        delivery: [70, '11 filler words, mostly in Methods'],
        structure: [71, 'Methods ran long; the close was cut short'],
        engagement: [74, 'Opened on a problem the panel knows'],
    },
    metrics: { pace_wpm: 142, filler_words: 11, filler_per_min: 0.7, pauses: 18, longest_pause_ms: 2100 },
    // Per slide: [time on slide, score], in slide order (14 slides in the demo deck).
    slides: [
        ['0:48', 76], ['1:17', 76], ['1:36', 72], ['1:34', 72], ['0:58', 72], ['1:14', 66], ['1:22', 64],
        ['1:06', 70], ['0:58', 82], ['0:58', 80], ['0:56', 78], ['0:58', 80], ['1:54', 74], ['0:36', 74],
    ],
    parts: [
        {
            used: '2:05',
            score: 76,
            change: 4,
            note: 'Strong opening',
            headline: 'A strong, personal opening',
            summary: 'You introduced the team and the study by name, then framed a problem the panel already cares about.',
            pillars: {
                content: [80, 'The problem is stated in one line at 0:48.'],
                delivery: [74, 'One “um” at 1:10; otherwise steady.'],
                structure: [76, 'Who you are, then why it matters.'],
                engagement: [72, 'Speaks to the panel directly.'],
            },
            metrics: { pace_wpm: 138, filler_words: 1, filler_per_min: 0.5, pauses: 2, longest_pause_ms: 1400 },
            transcript: [
                line('0:00', 'Good afternoon, panel. We are Jenny Rose Angeles, Josh Andrew Delos Santos and Ruselle Garcia, and our study is Khameo.', { slide: 1 }),
                line('0:26', 'It is an AI-assisted platform for personalized speech development that supports students before the thesis defense.', { slide: 1 }),
                line('0:48', 'Presenting is a skill students are graded on, but rarely trained in.', {
                    slide: 2,
                    note: { kind: 'strength', text: 'States the problem in one line.' },
                }),
                line('1:10', 'Students often rehearse alone, and um, feedback tends to come late or is inconsistent.', {
                    slide: 2,
                    marks: [{ kind: 'filler', text: 'um' }],
                    note: { kind: 'coaching', text: 'Pause instead of “um” before the key claim.' },
                }),
                line('1:40', 'Speech-to-text gives us a chance to return feedback soon after each practice.', { slide: 2 }),
            ],
            what_worked: { at: '0:48', text: 'One sentence names the problem the whole talk solves.' },
            what_to_improve: { at: '1:10', text: 'Drop the “um” before your key claim and let a short pause do the work.' },
            tip: {
                text: 'Keep this opening. Cut the filler before your key claim.',
                drill: '1-minute drill · Slides 1 and 2, with a 1-second pause where the “um” was.',
            },
        },
        {
            used: '3:10',
            score: 72,
            change: 2,
            note: '3 filler words',
            headline: 'A clear problem, objectives need a bridge',
            summary: 'The problem is well defined. The jump to your objectives was abrupt: link each objective back to the gap you named.',
            pillars: {
                content: [76, 'The gap is specific and believable.'],
                delivery: [68, '3 filler words in 3 minutes.'],
                structure: [70, 'Objectives arrive without a transition.'],
                engagement: [72, 'A relatable student example at 0:35.'],
            },
            metrics: { pace_wpm: 146, filler_words: 3, filler_per_min: 0.9, pauses: 4, longest_pause_ms: 1700 },
            transcript: [
                line('0:00', 'So what is the problem? Students prepare their slides, but not how they will say them.', { slide: 3 }),
                line('0:35', 'One of our respondents said she practised in front of a mirror the night before, and that was it.', {
                    slide: 3,
                    note: { kind: 'strength', text: 'A real example makes the gap concrete.' },
                }),
                line('1:36', 'Uh, our objectives are, like, three things.', {
                    slide: 4,
                    marks: [{ kind: 'filler', text: 'Uh' }, { kind: 'filler', text: 'like' }],
                    note: { kind: 'coaching', text: 'Bridge first: “To close that gap, we set three objectives.”' },
                }),
                line('2:10', 'First, give feedback right after practice. Second, score it on four clear pillars. Third, show progress over time.', { slide: 4 }),
                line('2:48', 'You know, these come straight from the problem we saw.', { slide: 4, marks: [{ kind: 'filler', text: 'You know' }] }),
            ],
            what_worked: { at: '0:35', text: 'The mirror example makes the problem real in one sentence.' },
            what_to_improve: { at: '1:36', text: 'Open the objectives with a bridge from the gap, not with “uh”.' },
            tip: {
                text: 'Say the bridge sentence out loud before slide 4 each time you practise.',
                drill: '90-second drill · Gap → bridge → three objectives, no fillers.',
            },
        },
        {
            used: '4:40',
            score: 68,
            change: 3,
            note: '40 s over plan',
            headline: 'Accurate, but long',
            summary: 'You explained each part of the system correctly. The long sentence on slide 6 and the detail on slide 7 cost you 40 seconds.',
            pillars: {
                content: [78, 'Every component is explained correctly.'],
                delivery: [66, '4 filler words; one 2.1 s pause.'],
                structure: [60, 'Slide 6 packs three ideas into one sentence.'],
                engagement: [70, 'Ties methods back to the student.'],
            },
            metrics: { pace_wpm: 150, filler_words: 4, filler_per_min: 0.9, pauses: 6, longest_pause_ms: 2100 },
            transcript: [
                line('0:00', 'Our system has three main parts. First, the student records a practice session in the browser.', { slide: 5 }),
                line('0:22', 'Um, the audio is converted to text, and we keep the timing of every word.', {
                    slide: 5,
                    marks: [{ kind: 'filler', text: 'Um' }],
                }),
                line('0:58', 'Next, an agent reads the transcript and compares it with the plan the student made, and then it prepares the scores and the feedback for every section.', {
                    slide: 6,
                    marks: [{ kind: 'long_sentence', text: 'and then it prepares the scores and the feedback for every section' }],
                    note: { kind: 'coaching', text: 'Split this into two sentences.' },
                }),
                pause('1:34', 2.1, 6),
                line('1:36', 'The rubric has four pillars: content, delivery, structure, um, engagement.', {
                    slide: 6,
                    marks: [{ kind: 'filler', text: 'um' }],
                }),
                line('2:12', 'Uh, we also compute pace, filler words, and pauses from the timing.', {
                    slide: 7,
                    marks: [{ kind: 'filler', text: 'Uh' }],
                }),
                line('3:34', 'Finally, the feedback is written in plain words so that, you know, it is easy to act on.', {
                    slide: 8,
                    marks: [{ kind: 'filler', text: 'you know' }],
                    note: { kind: 'strength', text: 'Ends on why it matters to the student.' },
                }),
            ],
            what_worked: { at: '0:00', text: 'Clear explanation of the three parts before going into detail.' },
            what_to_improve: { at: '0:58', text: 'The sentence on slide 6 carries three ideas. Say them one at a time.' },
            tip: {
                text: 'Time slides 6 and 7 on their own: 1:00 each.',
                drill: '2-minute drill · Slides 6 and 7 with a timer; stop at 2:00.',
            },
        },
        {
            used: '3:50',
            score: 80,
            change: 6,
            note: 'Clear use of numbers',
            headline: 'Your strongest section',
            summary: 'You led with the numbers and said what each one means. Keep this pattern for every result.',
            pillars: {
                content: [84, 'Every result comes with its number.'],
                delivery: [78, 'Calm pace; no fillers.'],
                structure: [80, 'Result → meaning, every time.'],
                engagement: [76, 'Invites the panel to compare.'],
            },
            metrics: { pace_wpm: 136, filler_words: 0, filler_per_min: 0, pauses: 3, longest_pause_ms: 1200 },
            transcript: [
                line('0:00', 'Thirty students used Khameo for two weeks.', { slide: 9 }),
                line('0:20', 'Their average practice score went from 64 to 76, a gain of 12 points.', {
                    slide: 9,
                    note: { kind: 'strength', text: 'Number first, then what it means.' },
                }),
                line('0:58', 'Pacing improved the most: 21 of 30 ended inside their planned time.', { slide: 10 }),
                line('1:56', 'Confidence ratings rose from 2.9 to 3.8 out of 5.', { slide: 11 }),
                line('2:52', 'In short, regular feedback changed how students rehearse, not just how they scored.', {
                    slide: 12,
                    note: { kind: 'coaching', text: 'Name one limitation of the sample here.' },
                }),
            ],
            what_worked: { at: '0:20', text: 'You gave the number, then what it means, in one breath.' },
            what_to_improve: { at: '2:52', text: 'Mention the sample size limit before the panel asks.' },
            tip: {
                text: 'Keep the number-then-meaning pattern; add one honest limitation.',
                drill: '1-minute drill · Each result in one sentence, then one limitation.',
            },
        },
        {
            used: '2:30',
            score: 74,
            change: -2,
            note: 'Ended abruptly',
            headline: 'A good summary that stops short',
            summary: 'The summary is accurate, but you ended 30 seconds early and skipped the closing takeaway.',
            pillars: {
                content: [76, 'Summary covers all three objectives.'],
                delivery: [74, 'Speeds up near the end.'],
                structure: [68, 'No closing takeaway.'],
                engagement: [76, 'Thanks the panel warmly.'],
            },
            metrics: { pace_wpm: 158, filler_words: 3, filler_per_min: 1.2, pauses: 3, longest_pause_ms: 1500 },
            transcript: [
                line('0:00', 'To sum up, Khameo gives students feedback within minutes of practising.', { slide: 13 }),
                line('0:40', 'It scores four pillars and shows how each section went.', { slide: 13 }),
                line('1:20', 'Um, and students improved, so, yeah.', {
                    slide: 13,
                    marks: [{ kind: 'filler', text: 'Um' }, { kind: 'filler', text: 'so, yeah' }],
                    note: { kind: 'coaching', text: 'Replace with one clear takeaway.' },
                }),
                line('1:54', 'Thank you, panel. We welcome your questions.', {
                    slide: 14,
                    note: { kind: 'strength', text: 'A clear hand-over to questions.' },
                }),
            ],
            what_worked: { at: '1:54', text: 'A clean hand-over to the panel’s questions.' },
            what_to_improve: { at: '1:20', text: 'End on one takeaway sentence instead of “so, yeah”.' },
            tip: {
                text: 'Write your last sentence down and say it the same way every time.',
                drill: '30-second drill · Summary → one takeaway → invite questions.',
            },
        },
    ],
    carry_forward: [
        { title: 'A strong opening', text: 'Your Introduction (76) named the problem in one line at 0:48.' },
        { title: 'Clear use of evidence', text: 'Results scored 80: every number came with what it means. Pace averaged 142 wpm, inside the 130–160 target.' },
    ],
    focus: [
        { title: 'Trim Methods', text: 'Methods ran 40 s over its 4:00 plan with 4 filler words. Split the long sentence on slide 6 and trim slide 7.' },
        { title: 'Finish the Conclusion', text: 'The Conclusion ended 30 s early and missed its closing point. End with one takeaway and invite questions.' },
    ],
    next_step: {
        title: 'Rehearse Methods and the Conclusion with a timer',
        text: 'Practise Methods on its own within 4:00, then the Conclusion within 3:00, before your next full run.',
        part: 2,
    },
};

// ---------------------------------------------------------------------------
// Memorized script (Figma: Memorized report · Overall and Section 1 to 5)
// ---------------------------------------------------------------------------

const MEMORIZED = {
    plan: ['2:00', '3:00', '4:00', '4:00', '2:00'],
    headline: 'A clear story. Strengthen recall in Methods.',
    summary:
        'Introduction, Problem and objectives, and Conclusion were delivered without cues. Methods needed two cue openings and Results one: rebuild the Methods sequence before adding detail.',
    band: 'developing',
    pillars: {
        content: [80, 'Main argument kept; limitations need detail'],
        delivery: [76, '4.2 s recall pause in Methods'],
        structure: [78, 'Signposted objectives; Methods order slipped'],
        engagement: [77, 'Contribution returned to in your own words'],
    },
    metrics: { pace_wpm: 132, filler_words: 12, filler_per_min: 0.8, pauses: 14, longest_pause_ms: 4200 },
    parts: [
        {
            used: '1:50',
            score: 82,
            change: 5,
            recall: [true, true, true, true, true],
            cues: 0,
            note: 'No cues',
            headline: 'A confident, well-signposted opening',
            summary: 'You established the preparation challenge and previewed the talk clearly, all from memory.',
            pillars: {
                content: [84, 'Preparation challenge stated at 00:42.'],
                delivery: [80, 'Steady pace; 0:10 under the 2:00 target.'],
                structure: [82, 'The preview at 01:18 maps the whole talk.'],
                engagement: [80, 'Opens on a problem the panel recognises.'],
            },
            metrics: { pace_wpm: 128, filler_words: 1, filler_per_min: 0.5, pauses: 2, longest_pause_ms: 1300 },
            transcript: [
                line('0:42', 'Preparing for a defense means more than knowing the research.', {
                    note: { kind: 'strength', text: 'States the challenge early.' },
                }),
                line('1:18', 'Today I’ll walk through the challenges, our guided practice, and how we evaluate readiness.', {
                    note: { kind: 'coaching', text: 'Add one bridge to the research gap.' },
                }),
            ],
            what_worked: { at: '0:42', text: 'Established the preparation challenge and previewed the talk clearly.' },
            what_to_improve: { at: '1:18', text: 'Keep the opening concise. End with one explicit bridge to the research gap.' },
            tip: {
                text: 'Keep the opening concise, then end with one explicit bridge to the research gap.',
                drill: '2-minute drill · Context → need → gap → preview, without opening a cue.',
            },
        },
        {
            used: '2:45',
            score: 84,
            change: 6,
            recall: [true, true, true],
            cues: 0,
            note: 'No cues',
            headline: 'Objectives linked to the gap, from memory',
            summary: 'You connected the preparation gap to all three objectives without a single cue. This is your strongest recall.',
            pillars: {
                content: [86, 'All three objectives trace back to the gap.'],
                delivery: [80, 'Confident, even pace.'],
                structure: [86, 'At 02:10 the gap leads straight into the objectives.'],
                engagement: [82, 'The panel hears why each objective matters.'],
            },
            metrics: { pace_wpm: 134, filler_words: 2, filler_per_min: 0.7, pauses: 3, longest_pause_ms: 1500 },
            transcript: [
                line('0:20', 'Audio-based evaluation lets students practise without a camera on them.', {
                    note: { kind: 'strength', text: 'Ties the design to student comfort.' },
                }),
                line('1:05', 'Our grading has two tiers: one score per section, and one for the whole talk.'),
                line('2:10', 'Each of those three objectives answers one part of the preparation gap.', {
                    note: { kind: 'strength', text: 'Objectives linked without cues.' },
                }),
            ],
            what_worked: { at: '2:10', text: 'You connected the preparation gap to all three objectives from memory.' },
            what_to_improve: { at: '1:05', text: 'Say what each tier is for, not only that there are two.' },
            tip: {
                text: 'Add one sentence on why the two tiers help the student.',
                drill: '90-second drill · Gap → three objectives → why two tiers.',
            },
        },
        {
            used: '4:20',
            score: 68,
            change: -4,
            recall: [true, false, true, false],
            cues: 2,
            note: '2 cue openings',
            headline: 'The sequence slipped',
            summary: 'You knew the parts of the system, but lost their order twice and opened the cues to find your place.',
            pillars: {
                content: [74, 'Each part is explained correctly once recalled.'],
                delivery: [62, '4.2 s pause before the backend.'],
                structure: [64, 'Backend came before the frontend.'],
                engagement: [70, 'Keeps the student in view.'],
            },
            metrics: { pace_wpm: 124, filler_words: 5, filler_per_min: 1.2, pauses: 5, longest_pause_ms: 4200 },
            transcript: [
                line('0:30', 'The student records in the browser, and the audio streams in small chunks.'),
                pause('1:43', 4.2),
                line('1:48', 'Um, the backend, so, Laravel keeps the sessions and the reports.', {
                    marks: [{ kind: 'filler', text: 'Um' }, { kind: 'filler', text: 'so' }],
                    note: { kind: 'coaching', text: 'Cue opened here. Practise the order: frontend → backend → data → audio.' },
                }),
                line('3:07', 'And, uh, the audio ingestion turns speech into timed text.', {
                    marks: [{ kind: 'filler', text: 'uh' }],
                    note: { kind: 'coaching', text: 'Cue opened here.' },
                }),
            ],
            what_worked: { at: '0:30', text: 'A clear start: the browser, then the audio stream.' },
            what_to_improve: { at: '1:43', text: 'You opened cues at 06:18 and 07:42. Rebuild the order before adding detail.' },
            tip: {
                text: 'Learn the four parts as a sequence first, then the detail of each.',
                drill: '2-minute drill · Frontend → backend → data → audio, without opening a cue.',
            },
        },
        {
            used: '4:05',
            score: 76,
            change: 2,
            recall: [true, true, true, false],
            cues: 1,
            note: '1 cue opening',
            headline: 'Solid results, one gap in recall',
            summary: 'You recalled the performance results well and opened the cues once, for data governance.',
            pillars: {
                content: [80, 'Results are specific and measured.'],
                delivery: [74, 'Calm, except near the cue.'],
                structure: [76, 'Results in a logical order.'],
                engagement: [72, 'Could say what results mean for students.'],
            },
            metrics: { pace_wpm: 136, filler_words: 2, filler_per_min: 0.5, pauses: 3, longest_pause_ms: 2600 },
            transcript: [
                line('0:25', 'Streaming latency stayed under 300 milliseconds per chunk.', {
                    note: { kind: 'strength', text: 'A measured result, said plainly.' },
                }),
                line('1:40', 'The evaluation engine returns a full report in about a minute.'),
                line('3:10', 'And for data, uh, recordings stay private and can’t be downloaded.', {
                    marks: [{ kind: 'filler', text: 'uh' }],
                    note: { kind: 'coaching', text: 'Cue opened here: say who can listen, then why.' },
                }),
            ],
            what_worked: { at: '0:25', text: 'Each performance result came with its number.' },
            what_to_improve: { at: '3:10', text: 'Data governance needed a cue. Learn it as: who can listen, and why.' },
            tip: {
                text: 'Practise the governance point until you can say it without the cue.',
                drill: '1-minute drill · Latency → engine → reliability → governance.',
            },
        },
        {
            used: '2:20',
            score: 80,
            change: 3,
            recall: [true, false, true],
            cues: 0,
            note: 'No cues',
            headline: 'Your contribution, in your own words',
            summary: 'You restated the study’s contribution without a cue. The limitation stayed general.',
            pillars: {
                content: [78, 'Limitation is too general.'],
                delivery: [80, 'A strong, steady finish.'],
                structure: [80, 'Summary → future work → questions.'],
                engagement: [82, 'Invites questions clearly.'],
            },
            metrics: { pace_wpm: 132, filler_words: 2, filler_per_min: 0.9, pauses: 1, longest_pause_ms: 1100 },
            transcript: [
                line('0:28', 'Khameo helps students rehearse and improve before they face the panel.', {
                    note: { kind: 'strength', text: 'The contribution, in your own words.' },
                }),
                line('1:10', 'There are some limits, and, um, we can improve it later.', {
                    marks: [{ kind: 'filler', text: 'um' }],
                    note: { kind: 'coaching', text: 'Name one concrete limitation.' },
                }),
            ],
            what_worked: { at: '0:28', text: 'You restated the study’s contribution without opening a cue.' },
            what_to_improve: { at: '1:10', text: 'Name one concrete limitation, add a future evaluation step, then invite questions.' },
            tip: {
                text: 'Replace “some limits” with one specific limitation.',
                drill: '45-second drill · Contribution → one limitation → future step → questions.',
            },
        },
    ],
    carry_forward: [
        { title: 'Objectives linked without cues', text: 'At 02:10, you connected the preparation gap to all three objectives from memory.' },
        { title: 'The contribution, in your own words', text: 'At 13:28, you restated the study’s contribution without opening a cue.' },
    ],
    focus: [
        { title: 'Rebuild the Methods sequence', text: 'At 06:18 and 07:42 you opened cues. Practise challenges → design → evaluation from memory.' },
        { title: 'Name one concrete limitation', text: 'At 14:10 the limits stayed general. Name one, add a future evaluation step, then invite questions.' },
    ],
    next_step: {
        title: 'A focused next step, not a full restart',
        text: 'Review Methods, then rehearse it on its own: all 4 key points within 4:00 and without opening a cue.',
        part: 2,
    },
};

// ---------------------------------------------------------------------------
// Practice question (Figma: Simulation report · Overall and the 5 question reports)
// ---------------------------------------------------------------------------

const QUESTION = {
    plan: ['3:00', '3:00', '3:00', '3:00', '3:00'],
    headline: 'A clear foundation. Make the evidence more concrete.',
    summary:
        'You explain the architecture with purpose and name its trade-offs. Your next step is to make each technical choice concrete: choice, reason, then one real example.',
    band: 'developing',
    pillars: {
        content: [81, 'Purpose is easy to understand'],
        delivery: [74, 'Questions 3 and 4 take 8 minutes'],
        structure: [77, 'Signpost each technical choice'],
        engagement: [81, 'Keep the panel’s takeaway explicit'],
    },
    metrics: { pace_wpm: 138, filler_words: 9, filler_per_min: 0.6, pauses: 12, longest_pause_ms: 2400 },
    parts: [
        {
            short: 'Audio-only architecture',
            used: '2:02',
            score: 80,
            change: null,
            note: 'A clear, defensible choice',
            headline: 'A clear, defensible choice',
            summary: 'You justify audio-only with what the panel actually evaluates. Bring the privacy benefit forward instead of saving it for the end.',
            pillars: {
                content: [84, 'The core reason is stated at 00:03.'],
                delivery: [76, 'A 02:02 answer could be tighter.'],
                structure: [80, 'The privacy point arrives after the cost point.'],
                engagement: [80, 'The student-comfort point lands well.'],
            },
            metrics: { pace_wpm: 140, filler_words: 1, filler_per_min: 0.5, pauses: 2, longest_pause_ms: 1200 },
            transcript: [
                line('0:03', 'We chose audio-only because the panel evaluates how students speak, not how they look on camera.', {
                    note: { kind: 'coaching', text: 'State the trade-off earlier.' },
                }),
                line('0:21', 'Video would add bandwidth and storage costs on student phones without improving speech feedback.'),
                line('0:42', 'Audio is also less intrusive. Students are more willing to practise when no camera is recording them.'),
                line('1:01', 'It keeps sensitive data smaller, too. We only store what we need to evaluate delivery.', {
                    note: { kind: 'strength', text: 'Privacy by design, said plainly.' },
                }),
            ],
            what_worked: { at: '1:01', text: '“We only store what we need to evaluate delivery” shows privacy by design. Keep it as a key point.' },
            what_to_improve: { at: '0:03', text: 'Your opening is strong, but name the trade-off (no eye contact or posture) early, before the panel raises it.' },
            tip: {
                text: 'Lead with the evaluation goal, then give two supporting reasons: privacy and device cost. Close with the trade-off you accepted.',
                drill: '60-second drill · Goal → two reasons → trade-off. Name the trade-off in the last 15 seconds.',
            },
        },
        {
            short: 'Decoupled technology stack',
            used: '3:02',
            score: 82,
            change: null,
            note: 'Each part, one job',
            headline: 'Each part has one clear job',
            summary: 'You named every layer and what it is responsible for. Add one example of the parts working together in real time.',
            pillars: {
                content: [84, 'Every layer and its job is named.'],
                delivery: [80, 'Even pace throughout.'],
                structure: [82, 'Front to back, in order.'],
                engagement: [80, 'Keeps it about the student.'],
            },
            metrics: { pace_wpm: 136, filler_words: 2, filler_per_min: 0.7, pauses: 2, longest_pause_ms: 1400 },
            transcript: [
                line('0:10', 'Each part does one job. The app records, Laravel keeps the records, and the Python service listens and scores.', {
                    note: { kind: 'strength', text: 'One sentence maps the whole stack.' },
                }),
                line('1:20', 'Because they’re separate, um, a slow evaluation never freezes the recording.', {
                    marks: [{ kind: 'filler', text: 'um' }],
                }),
                line('2:30', 'Supabase stores the files, and only the owner can stream them.', {
                    note: { kind: 'coaching', text: 'Give one moment where all parts work together.' },
                }),
            ],
            what_worked: { at: '0:10', text: 'One sentence maps the whole stack before the detail.' },
            what_to_improve: { at: '2:30', text: 'Walk through one live moment: a word spoken, sent, transcribed and shown.' },
            tip: {
                text: 'Add a 20-second “one word’s journey” example.',
                drill: '90-second drill · Layers → one word’s journey → why it stays responsive.',
            },
        },
        {
            short: '16 kHz audio streaming',
            used: '4:01',
            score: 74,
            change: null,
            note: 'Over 4 minutes',
            headline: 'Correct, but the “why” comes late',
            summary: 'Your technical detail is right, but the reason for 16 kHz mono and small chunks only arrives after two minutes.',
            pillars: {
                content: [80, 'The settings are explained correctly.'],
                delivery: [68, '4:01 for one answer.'],
                structure: [72, 'The reason comes after the detail.'],
                engagement: [74, 'Hard to follow without the reason first.'],
            },
            metrics: { pace_wpm: 142, filler_words: 3, filler_per_min: 0.7, pauses: 4, longest_pause_ms: 2400 },
            transcript: [
                line('0:15', 'We capture 16 kHz mono PCM and send it in 512-byte chunks.'),
                line('0:50', 'Uh, the sample rate, the bit depth, and the buffer size are all set in the capture step.', {
                    marks: [{ kind: 'filler', text: 'Uh' }],
                }),
                line('2:20', 'The reason is that speech only needs 16 kHz, and small chunks keep the delay low.', {
                    note: { kind: 'coaching', text: 'Say this first.' },
                }),
            ],
            what_worked: { at: '2:20', text: 'The reason is right: speech needs 16 kHz, and small chunks keep the delay low.' },
            what_to_improve: { at: '0:15', text: 'After 05:54, say why 16 kHz mono and 512-byte chunks suit live speech feedback, before the settings.' },
            tip: {
                text: 'Answer with the reason first, then the settings.',
                drill: '60-second drill · Why → settings → what it means for the student.',
            },
        },
        {
            short: 'Two-tier grading',
            used: '3:59',
            score: 72,
            change: null,
            note: 'Needs one example',
            headline: 'The tiers are named, not shown',
            summary: 'You named both tiers, but described dimensions instead of findings. Walk through one section score to show how it works.',
            pillars: {
                content: [74, 'Dimensions, not findings.'],
                delivery: [70, 'Long for the point it makes.'],
                structure: [72, 'No example to anchor it.'],
                engagement: [74, 'The panel needs one concrete case.'],
            },
            metrics: { pace_wpm: 134, filler_words: 2, filler_per_min: 0.5, pauses: 3, longest_pause_ms: 1900 },
            transcript: [
                line('0:12', 'There are two tiers: per-section scores, and the overall evaluation.'),
                line('0:26', 'The overall uses the four pillars, which are content, delivery, structure and engagement.', {
                    note: { kind: 'coaching', text: 'Add only evidence you can substantiate.' },
                }),
                line('2:40', 'So the student sees where in the talk they lost points.', {
                    note: { kind: 'strength', text: 'The benefit to the student is clear.' },
                }),
            ],
            what_worked: { at: '2:40', text: 'You said why it helps: the student sees where they lost points.' },
            what_to_improve: { at: '0:26', text: 'At 09:31, you name dimensions, not findings. Add only evidence you can substantiate.' },
            tip: {
                text: 'Walk through one section: its score, the pillar that pulled it down, and the tip it gave.',
                drill: '90-second drill · Interpretation → supporting evidence → limitation.',
            },
        },
        {
            short: 'Recording privacy',
            used: '1:36',
            score: 82,
            change: null,
            note: 'Concise and clear',
            headline: 'Thoughtful boundaries',
            summary: 'You named the audio-only trade-off and the privacy rules instead of overselling the system.',
            pillars: {
                content: [84, 'Clear rules on who can listen.'],
                delivery: [80, 'Concise: 1:36.'],
                structure: [82, 'Rule → reason → result.'],
                engagement: [82, 'Reassuring without overselling.'],
            },
            metrics: { pace_wpm: 136, filler_words: 1, filler_per_min: 0.6, pauses: 1, longest_pause_ms: 1000 },
            transcript: [
                line('0:08', 'Only the student, and the coach they invite, can listen to a recording.', {
                    note: { kind: 'strength', text: 'A clear access rule.' },
                }),
                line('0:40', 'Recordings stream in the page and can’t be downloaded.'),
                line('1:05', 'And the AI service only receives audio to evaluate it, never to train on it.'),
            ],
            what_worked: { at: '0:08', text: 'You named who can listen before anything else.' },
            what_to_improve: { at: '1:05', text: 'Say how long recordings are kept.' },
            tip: {
                text: 'Add the retention period in one sentence.',
                drill: '45-second drill · Who can listen → no downloads → how long it’s kept.',
            },
        },
    ],
    carry_forward: [
        { title: 'A relevant, human motivation', text: 'At 00:42, you explain that students practise more freely without a camera. That makes the audio-only choice relatable.' },
        { title: 'Thoughtful boundaries', text: 'You name the audio-only trade-off and the privacy rules instead of overselling the system.' },
    ],
    focus: [
        { title: 'Explain the “why” in your methods', text: 'After 05:54, say why 16 kHz mono and 512-byte chunks suit live speech feedback.' },
        { title: 'Separate evidence from interpretation', text: 'At 09:31, you name dimensions, not findings. Add only evidence you can substantiate.' },
    ],
    next_step: {
        title: 'A focused next step, not a full restart',
        text: 'Review question 4, then retry it in 90 seconds: interpretation → supporting evidence → limitation. Follow with a 60-second answer to question 3.',
        part: 3,
    },
};

const SAMPLES = { visual: VISUAL, memorized: MEMORIZED, question: QUESTION };

// ---------------------------------------------------------------------------
// Practice History and Compare attempts (Figma: Practice History, Practice Attempt Comparison, view report)
// ---------------------------------------------------------------------------

/** ISO time `days` ago at "HH:MM". */
function daysAgo(days, hhmm) {
    const [hours, minutes] = hhmm.split(':').map(Number);
    const date = new Date();
    date.setDate(date.getDate() - days);
    date.setHours(hours, minutes, 0, 0);
    return date.toISOString();
}

export const HISTORY = [
    { id: 'history-5', title: 'Thesis defense intro', mode: 'memorized', recorded_at: daysAgo(0, '09:15'), length_ms: ms('2:40'), score: null, status: 'processing' },
    { id: 'history-1', title: 'Elevator pitch v3', mode: 'visual', recorded_at: daysAgo(3, '18:40'), length_ms: ms('1:48'), score: 75, status: 'evaluated' },
    { id: 'history-2', title: 'Tell me about yourself', mode: 'question', recorded_at: daysAgo(7, '20:05'), length_ms: ms('1:35'), score: 71, status: 'evaluated' },
    { id: 'history-3', title: 'Elevator pitch v2', mode: 'visual', recorded_at: daysAgo(10, '19:30'), length_ms: ms('1:56'), score: 69, status: 'evaluated' },
    { id: 'history-4', title: 'Behavioral: conflict story', mode: 'question', recorded_at: daysAgo(12, '21:10'), length_ms: ms('2:20'), score: 64, status: 'evaluated' },
    { id: 'history-6-fail', title: 'Class report draft', mode: 'visual', recorded_at: daysAgo(21, '16:45'), length_ms: ms('4:12'), score: null, status: 'failed' },
    { id: 'history-7', title: 'Job interview run', mode: 'question', recorded_at: daysAgo(26, '10:20'), length_ms: ms('3:05'), score: null, status: 'pending' },
];

const ELEVATOR_V2 = HISTORY.find((item) => item.id === 'history-3');
const ELEVATOR_V3 = HISTORY.find((item) => item.id === 'history-1');

/** Keyed "older|newer". */
export const COMPARISONS = {
    'history-3|history-1': {
        a: {
            id: ELEVATOR_V2.id,
            title: ELEVATOR_V2.title,
            recorded_at: ELEVATOR_V2.recorded_at,
            length_ms: ELEVATOR_V2.length_ms,
            score: 69,
            feedback: 'Strong content. Slow down in the closing and cut the repeated “um” before key points.',
        },
        b: {
            id: ELEVATOR_V3.id,
            title: ELEVATOR_V3.title,
            recorded_at: ELEVATOR_V3.recorded_at,
            length_ms: ELEVATOR_V3.length_ms,
            score: 75,
            feedback: 'Clear opening. Shorten the middle section and open with a question to lift Engagement.',
        },
        summary: 'Content gained the most (+12), and filler words dropped from 6.1 to 4.2 per minute. Pause control did not move.',
        pillars: [
            { id: 'content', name: 'Content', a: 70, b: 82 },
            { id: 'delivery', name: 'Delivery', a: 66, b: 71 },
            { id: 'structure', name: 'Structure', a: 64, b: 70 },
            { id: 'engagement', name: 'Engagement', a: 74, b: 78 },
        ],
        // The criteria (factors) inside the pillars that changed the most, plus any that didn't move.
        factors: [
            { id: 'evidence', name: 'Supporting Evidence & Examples', a: 70, b: 80 },
            { id: 'flow', name: 'Logical Flow & Transitions', a: 72, b: 84 },
            { id: 'pauses', name: 'Unplanned Pauses & Hesitations', a: 66, b: 66 },
            { id: 'stories', name: 'Stories & Relatable Examples', a: 70, b: 76 },
        ],
        // better: which way is an improvement ('lower', 'higher', or 'target' for inside { min, max }).
        metrics: [
            { id: 'pace_wpm', name: 'Pace', unit: 'wpm', a: 147, b: 138, better: 'target', target: PACE_TARGET },
            { id: 'filler_per_min', name: 'Filler words per min', unit: null, a: 6.1, b: 4.2, better: 'lower' },
            { id: 'long_pauses', name: 'Long pauses', unit: null, a: 9, b: 6, better: 'lower' },
            { id: 'length_ms', name: 'Length', unit: 'ms', a: ELEVATOR_V2.length_ms, b: ELEVATOR_V3.length_ms, better: 'target', target: null },
        ],
    },
};

// ---------------------------------------------------------------------------
// Building a recording and a report for a session
// ---------------------------------------------------------------------------

const ENTRY_STATUS = { evaluated: 'evaluated', processing: 'processing', failed: 'failed', pending: 'saved' };

/** A new mock entry for a demo/setup session or a sample history session; null when there's no such session. */
export function mockRecording(sessionId) {
    const base = { session_id: sessionId, attempt: 1, retry_count: 0, sent_at: null, failure: null, score: null };
    const session = mockSessionOf(sessionId);
    if (session) {
        const sample = SAMPLES[session.mode];
        return {
            ...base,
            title: session.title,
            mode: session.mode,
            recorded_at: new Date().toISOString(),
            length_ms: sample.parts.reduce((sum, part) => sum + ms(part.used), 0),
            status: 'saved',
            seeded: false,
        };
    }
    const item = HISTORY.find((entry) => entry.id === sessionId);
    if (!item) return null;
    return {
        ...base,
        title: item.title,
        mode: item.mode,
        attempt: 2,
        recorded_at: item.recorded_at,
        length_ms: item.length_ms,
        status: ENTRY_STATUS[item.status],
        sent_at: item.status === 'processing' ? Date.now() : null,
        failure: item.status === 'failed' ? 'too_quiet' : null,
        score: item.score,
        seeded: true,
    };
}

/** The session the report is about: the recorded one, or (for a history sample) the demo of its kind. */
function sessionFor(entry) {
    const session = mockSessionOf(entry.session_id) ?? mockSessionOf(`demo-${entry.mode}`);
    return { ...session, title: entry.title };
}

/** The Report for an evaluated entry (see report.api.js and docs/api-practice-report.md). */
export function mockReport(entry) {
    const session = sessionFor(entry);
    const sample = SAMPLES[session.mode];
    const items = session.mode === 'question' ? session.questions : session.sections;
    const sampleUsed = sample.parts.reduce((sum, part) => sum + ms(part.used), 0);
    // History samples stretch the sample's times to their own length. A real recording keeps the sample's times,
    // so a short test recording still reads like a full report (its notes talk about those times).
    const usedScale = entry.seeded ? entry.length_ms / sampleUsed : 1;
    const planMs = session.estimated_minutes * MINUTE;

    // Scores move together so they still average to the entry's score (history samples have their own).
    const sampleScore = Math.round(average(sample.parts.slice(0, items.length).map((part) => part.score)) || 0);
    const shift = entry.score === null ? 0 : entry.score - sampleScore;

    let cursor = 0;
    let slideCursor = 0;
    const parts = items.map((item, index) => {
        const part = sample.parts[index % sample.parts.length];
        const duration = Math.max(SECOND, Math.round((ms(part.used) * usedScale) / SECOND) * SECOND);
        const start = cursor;
        cursor += duration;
        const slides = session.mode === 'visual' ? slidesFor(item, sample, start, duration, slideCursor, shift) : [];
        slideCursor += item.slides?.length ?? 0;
        // Missed key points: the first `cues` of them were found by opening the cues, the rest were skipped.
        let cuesLeft = part.cues ?? 0;
        const keyPoints =
            session.mode === 'memorized'
                ? item.points.map((text, pointIndex) => {
                      const recalled = recallFor(part.recall, pointIndex, item.points.length);
                      const opened = !recalled && cuesLeft > 0;
                      if (opened) cuesLeft -= 1;
                      return { text, recalled, cue_opened: opened };
                  })
                : [];
        return {
            index,
            title: session.mode === 'question' ? part.short ?? `Question ${index + 1}` : item.title,
            question: session.mode === 'question' ? item.text : null,
            start_ms: start,
            end_ms: start + duration,
            // The sample's plan where the session has the sample's number of parts; otherwise the estimate, split evenly.
            plan_ms:
                items.length === sample.plan.length
                    ? ms(sample.plan[index])
                    : Math.round(planMs / items.length / SECOND) * SECOND,
            score: clamp(part.score + shift),
            change: part.change,
            note: part.note,
            headline: part.headline,
            summary: part.summary,
            pillars: pillars(part.pillars).map((pillar) => ({ ...pillar, score: clamp(pillar.score + shift) })),
            metrics: part.metrics,
            key_points: keyPoints,
            cue_openings: session.mode === 'memorized' ? part.cues : 0,
            slides,
            transcript: part.transcript.map(({ at, ...rest }) => ({
                ...rest,
                at_ms: start + Math.min(Math.round(ms(at) * usedScale), duration - SECOND),
                // Slide numbers follow this session's own deck.
                slide: rest.slide && slides.length ? slideAt(slides, start + Math.round(ms(at) * usedScale)) : null,
            })),
            what_worked: atSession(part.what_worked, start, usedScale),
            what_to_improve: atSession(part.what_to_improve, start, usedScale),
            tip: part.tip,
        };
    });

    const keyPoints = parts.flatMap((part) => part.key_points);
    return {
        session_id: entry.session_id,
        title: entry.title,
        mode: session.mode,
        recorded_at: entry.recorded_at,
        presenter: { name: 'Jane Cruz' },
        plan_ms: parts.reduce((sum, part) => sum + part.plan_ms, 0),
        used_ms: cursor,
        score: Math.round(average(parts.map((part) => part.score))),
        score_basis: session.mode === 'question' ? 'Average of the question scores' : 'Average of the section scores',
        headline: sample.headline,
        summary: sample.summary,
        band: sample.band,
        weights: session.mode === 'question' ? { content: 25, delivery: 25, structure: 25, engagement: 25 } : WEIGHTS,
        pillars: pillars(sample.pillars).map((pillar) => ({ ...pillar, score: clamp(pillar.score + shift) })),
        metrics: {
            ...sample.metrics,
            pace_target: PACE_TARGET,
            cue_openings: parts.reduce((sum, part) => sum + part.cue_openings, 0),
            key_points: { covered: keyPoints.filter((point) => point.recalled).length, total: keyPoints.length },
            answered: { count: session.mode === 'question' ? parts.length : 0, total: session.mode === 'question' ? parts.length : 0 },
        },
        audio: { url: mockAudioUrl(cursor), duration_ms: cursor },
        parts,
        carry_forward: sample.carry_forward,
        focus: sample.focus,
        next_step: { ...sample.next_step, part: Math.min(sample.next_step.part, parts.length - 1) },
    };
}

/** The slides of one section, with their times and scores (the sample's per-slide numbers where the deck matches). */
function slidesFor(section, sample, start, duration, firstIndex, shift) {
    const count = section.slides.length;
    const sampleSlides = sample.slides.slice(firstIndex, firstIndex + count);
    const useSample = sampleSlides.length === count && count > 0;
    const sampleTotal = useSample ? sampleSlides.reduce((sum, [clock]) => sum + ms(clock), 0) : 0;
    let cursor = start;
    return section.slides.map((slide, index) => {
        const length = useSample
            ? Math.round((ms(sampleSlides[index][0]) * duration) / sampleTotal / SECOND) * SECOND
            : Math.round(duration / count / SECOND) * SECOND;
        const end = index === count - 1 ? start + duration : cursor + length;
        const item = {
            number: slide.number,
            title: slide.title,
            image_url: slide.image_url ?? null,
            start_ms: cursor,
            end_ms: end,
            score: clamp((useSample ? sampleSlides[index][1] : 74) + shift),
        };
        cursor = end;
        return item;
    });
}

function slideAt(slides, atMs) {
    return (slides.find((slide) => atMs >= slide.start_ms && atMs < slide.end_ms) ?? slides.at(-1)).number;
}

/** Which key points were recalled: the sample's pattern, stretched to this section's number of points. */
function recallFor(pattern, index, count) {
    if (count === pattern.length) return pattern[index];
    return index < Math.round((countRecalled(pattern) / pattern.length) * count);
}

function countRecalled(pattern) {
    return pattern.filter(Boolean).length;
}

function atSession(moment, start, scale) {
    return { at_ms: start + Math.round(ms(moment.at) * scale), text: moment.text };
}

function average(values) {
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function clamp(score) {
    return Math.max(0, Math.min(100, Math.round(score)));
}

// ---------------------------------------------------------------------------
// Sample audio: a soft, quiet hum the length of the recording, so players and seeking work in the mock.
// Made on first use and kept for the page's life (about 0.5 MB per minute).
// ---------------------------------------------------------------------------

const AUDIO_RATE = 8000;
const audioCache = new Map();

/** A blob: URL of a playable WAV `lengthMs` long. */
export function mockAudioUrl(lengthMs) {
    const seconds = Math.max(1, Math.round(lengthMs / SECOND));
    if (audioCache.has(seconds)) return audioCache.get(seconds);
    const samples = seconds * AUDIO_RATE;
    const buffer = new ArrayBuffer(44 + samples);
    const view = new DataView(buffer);
    const text = (offset, value) => [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
    text(0, 'RIFF');
    view.setUint32(4, 36 + samples, true);
    text(8, 'WAVE');
    text(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, AUDIO_RATE, true);
    view.setUint32(28, AUDIO_RATE, true); // bytes per second (8-bit)
    view.setUint16(32, 1, true);
    view.setUint16(34, 8, true);
    text(36, 'data');
    view.setUint32(40, samples, true);
    for (let index = 0; index < samples; index += 1) {
        // 180 Hz hum that swells every 2 seconds, like someone talking quietly in the distance.
        const swell = 0.5 + 0.5 * Math.sin((2 * Math.PI * index) / (AUDIO_RATE * 2));
        view.setUint8(44 + index, 128 + Math.round(10 * swell * Math.sin((2 * Math.PI * 180 * index) / AUDIO_RATE)));
    }
    const url = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
    audioCache.set(seconds, url);
    return url;
}
