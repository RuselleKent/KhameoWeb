// FRONTEND ONLY: starting values and helpers for the "Create a group activity" wizard.
// The Units, criteria and sample material below are placeholders. Replace them with data
// from the backend (the group's Units, the default rubric, the uploaded file) later.

export const UNITS = [
    { id: 'bsit-4a', name: 'BSIT 4-A', memberCount: 12, coach: 'Rina Villanueva', coHost: 'Alex Reyes' },
    { id: 'bscs-4b', name: 'BSCS 4-B', memberCount: 10, coach: 'Marco Dela Cruz', coHost: 'Alex Reyes' },
    { id: 'speech-club', name: 'Speech Club Officers', memberCount: 6, coach: 'Rina Villanueva', coHost: null },
];

export const TIME_LIMITS = [5, 10, 15, 20, 30, 45, 60];

export const ATTEMPT_OPTIONS = [1, 2, 3];

export const NOTIFY_OPTIONS = ['10 minutes before', '30 minutes before', '1 hour before', '1 day before'];

/**
 * The four pillars, their default weight, and the factors under each.
 * Factor weights inside a pillar add up to 100. `on: false` means "Not scored".
 */
export const DEFAULT_PILLARS = [
    {
        id: 'content',
        name: 'Content',
        short: 'C',
        weight: 30,
        factors: [
            {
                id: 'topic',
                name: 'Topic & Audience Alignment',
                description: 'Measures how directly your content stays on-topic and matches your target audience’s expectations.',
                weight: 20,
                on: true,
            },
            {
                id: 'depth',
                name: 'Depth & Conceptual Accuracy',
                description: 'Evaluates the technical accuracy, detail, and substance of your ideas without superficial claims.',
                weight: 35,
                on: true,
            },
            {
                id: 'evidence',
                name: 'Supporting Evidence & Examples',
                description: 'Assesses how effectively you support main claims with concrete data, facts, or real-world examples.',
                weight: 25,
                on: true,
            },
            {
                id: 'clarity',
                name: 'Core & Message Clarity',
                description: 'Checks how clearly your central argument is defined and reinforced throughout your speech.',
                weight: 20,
                on: true,
            },
            {
                id: 'outline',
                name: 'Planned Outline Coverage',
                description: 'Tracks the percentage of your uploaded slide topics or planned outline cards covered during speech.',
                weight: 0,
                on: false,
            },
        ],
    },
    {
        id: 'delivery',
        name: 'Delivery',
        short: 'D',
        weight: 20,
        factors: [
            {
                id: 'pace',
                name: 'Speaking Pace (WPM)',
                description: 'Measures speaking speed in words per minute (Target: 130–160 WPM) to prevent rushing or dragging.',
                weight: 20,
                on: true,
            },
            {
                id: 'filler',
                name: 'Filler Word Density',
                description: 'Penalizes frequent verbal crutches ("um", "uh", "so", "like") that disrupt verbal professionalism.',
                weight: 20,
                on: true,
            },
            {
                id: 'pauses',
                name: 'Unplanned Pauses & Hesitations',
                description: 'Identifies awkward silences exceeding 2.5s that interrupt flow versus intentional rhetorical pauses.',
                weight: 20,
                on: true,
            },
            {
                id: 'vocal',
                name: 'Vocal Variety & Pitch Modulation',
                description: 'Measures pitch inflection and vocal dynamic range to ensure delivery sounds natural rather than monotone.',
                weight: 20,
                on: true,
            },
            {
                id: 'enunciation',
                name: 'Speech Clarity & Enunciation',
                description: 'Evaluates pronunciation accuracy and audio clarity to catch mumbled or slurred words.',
                weight: 20,
                on: true,
            },
        ],
    },
    {
        id: 'structure',
        name: 'Structure',
        short: 'S',
        weight: 25,
        factors: [
            {
                id: 'intro',
                name: 'Introduction & Hook Execution',
                description: 'Scores how effectively your opening 15% introduces your topic and captures listener interest.',
                weight: 25,
                on: true,
            },
            {
                id: 'flow',
                name: 'Logical Flow & Transitions',
                description: 'Evaluates the presence of clear transitional phrases connecting your ideas seamlessly.',
                weight: 25,
                on: true,
            },
            {
                id: 'section-time',
                name: 'Section Time Allocation',
                description: 'Compares actual time spent per slide against your planned duration to prevent uneven coverage.',
                weight: 0,
                on: false,
            },
            {
                id: 'conclusion',
                name: 'Conclusion & Call-to-Action',
                description: 'Checks if your final 15% delivers a clear summary and strong final call-to-action or conclusion.',
                weight: 25,
                on: true,
            },
            {
                id: 'time',
                name: 'Overall Time Management',
                description: 'Scores how close your total rehearsal duration lands within your designated time limit.',
                weight: 25,
                on: true,
            },
        ],
    },
    {
        id: 'engagement',
        name: 'Engagement',
        short: 'E',
        weight: 15,
        // FRONTEND ONLY: placeholder Engagement factors (the design didn't show them). Replace with the real ones.
        factors: [
            {
                id: 'energy',
                name: 'Energy & Enthusiasm',
                description: 'Placeholder: how lively and confident the delivery sounds.',
                weight: 34,
                on: true,
            },
            {
                id: 'questions',
                name: 'Audience Prompts & Questions',
                description: 'Placeholder: use of rhetorical questions and prompts that involve listeners.',
                weight: 33,
                on: true,
            },
            {
                id: 'stories',
                name: 'Stories & Relatable Examples',
                description: 'Placeholder: use of stories or examples the audience can relate to.',
                weight: 33,
                on: true,
            },
        ],
    },
];

export const DEFAULT_CUSTOM = [
    {
        id: 'visual-aids',
        name: 'Use of visual aids',
        description: 'Slides are clear, readable, and support the argument.',
        weight: 10,
    },
];

export const SAMPLE_FILE = { name: 'KHAMEO_14_Slide_Defense_Presentation.pptx', slides: 14 };

export const SAMPLE_SECTIONS = [
    { id: 1, title: 'Introduction', from: 1, to: 2, minutes: 2 },
    { id: 2, title: 'Problem and objectives', from: 3, to: 4, minutes: 3 },
    { id: 3, title: 'Methods', from: 5, to: 8, minutes: 4 },
    { id: 4, title: 'Results', from: 9, to: 12, minutes: 4 },
    { id: 5, title: 'Conclusion', from: 13, to: 14, minutes: 3 },
];

/** A fresh copy of the wizard's starting values. */
export function createInitialActivity() {
    return {
        title: 'Persuasive speech · Round 2',
        instructions:
            'Deliver a 5-minute persuasive speech on a campus issue. Use at least 3 slides. Only your submitted take is evaluated, so rehearse in Solo Practice first.',
        timeLimit: 5,
        unitIds: ['bsit-4a', 'bscs-4b'],
        pillars: structuredClone(DEFAULT_PILLARS),
        custom: structuredClone(DEFAULT_CUSTOM),
        delivery: { method: 'guided', goal: 'visual' },
        content: {
            provider: 'host',
            file: SAMPLE_FILE,
            sections: structuredClone(SAMPLE_SECTIONS),
            topic: '',
            questions: [],
        },
        schedule: {
            release: 'scheduled',
            releaseDate: '2026-11-09',
            releaseTime: '07:00',
            dueDate: '2026-11-13',
            dueTime: '23:59',
            attempts: 2,
        },
        saveAsTemplate: true,
        notify: ['1 hour before'],
    };
}

/** Sum of the pillar weights plus the custom criteria weights (should be 100). */
export function criteriaTotal(pillars, custom) {
    const sum = (items) => items.reduce((total, item) => total + item.weight, 0);
    return sum(pillars) + sum(custom);
}

/** Sum of the weights of the factors that are turned on (should be 100). */
export function factorTotal(pillar) {
    return pillar.factors.filter((factor) => factor.on).reduce((total, factor) => total + factor.weight, 0);
}

/** Shares 100% evenly across the factors that are on. Factors that are off get 0. */
export function spreadEvenly(factors) {
    const onCount = factors.filter((factor) => factor.on).length;
    const share = onCount ? Math.floor(100 / onCount) : 0;
    let leftover = 100 - share * onCount;

    return factors.map((factor) => {
        if (!factor.on) {
            return { ...factor, weight: 0 };
        }
        const extra = leftover > 0 ? 1 : 0;
        leftover -= extra;
        return { ...factor, weight: share + extra };
    });
}

/** "2026-11-09" + "07:00" → "Mon, Nov 9, 7:00 AM". */
export function formatDateTime(date, time) {
    if (!date) {
        return '—';
    }
    const value = new Date(`${date}T${time || '00:00'}`);
    const day = value.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const clock = value.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `${day}, ${clock}`;
}