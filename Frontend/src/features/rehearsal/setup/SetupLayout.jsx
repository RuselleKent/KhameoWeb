// FRONTEND ONLY: no backend yet. "Set up your session" (/rehearsal/new/setup/…), opened by
// New rehearsal → Start from scratch or Use template (?template=). Each step is its own route inside
// this layout, which keeps the draft (setupDraft.js), the title, the step bar and the footer.

import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import { emptyDraft, loadDraft, saveDraft, SETUP_STEPS, stepProblem, stepUrl } from './setupDraft';
import SetupFooter from './SetupFooter';

export default function SetupLayout() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    // A template starts a fresh draft (saved straight away); otherwise carry on with the saved one.
    const [draft, setDraft] = useState(() => {
        const template = searchParams.get('template');
        if (!template) return loadDraft() ?? emptyDraft();
        const fresh = emptyDraft(template);
        saveDraft(fresh);
        return fresh;
    });

    const last = pathname.split('/').filter(Boolean).pop();
    const index = Math.max(
        0,
        SETUP_STEPS.findIndex((step) => step.path === last),
    );
    const step = SETUP_STEPS[index];
    const isReview = index === SETUP_STEPS.length - 1;
    const problem = stepProblem(index, draft);

    /** change({ title: 'New title' }) merges into the draft and saves it. */
    function change(update) {
        setDraft((current) => {
            const next = { ...current, ...update };
            saveDraft(next);
            return next;
        });
    }

    function next() {
        saveDraft(draft);
        navigate(stepUrl(index + 1));
        window.scrollTo({ top: 0 });
    }

    return (
        <section className="flex min-h-[calc(100dvh-4rem)] flex-col">
            <title>{isReview ? 'Review · Khameo' : 'Set up your session · Khameo'}</title>

            <header className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight text-ink">
                        {isReview ? 'Review' : 'Set up your session'}
                    </h1>
                    <p className="mt-1 text-sm font-semibold text-muted">
                        {isReview ? 'Step 5 of 5 · New rehearsal' : 'Live Rehearsal · New session'}
                    </p>
                </div>
                {!isReview && (
                    <span className="rounded-lg bg-divider/70 px-3 py-1.5 text-sm font-semibold text-muted">
                        Draft saved
                    </span>
                )}
            </header>

            <StepBar current={index} />

            <div className="mt-4 flex flex-1 flex-col">
                <Outlet context={{ draft, change }} />
            </div>

            {/* The review step has its own footer (Start now / Schedule). */}
            {!isReview && (
                <SetupFooter back={index > 0 ? stepUrl(index - 1) : undefined} hint={problem ?? `Next: ${step.next}`}>
                    <Button size="sm" disabled={Boolean(problem)} onClick={next}>
                        Continue
                    </Button>
                </SetupFooter>
            )}
        </section>
    );
}

/** Five bars with labels. Steps already passed are links back to them. */
function StepBar({ current }) {
    return (
        <ol className="mt-6 grid grid-cols-5 gap-3">
            {SETUP_STEPS.map((step, index) => {
                const done = index < current;
                const content = (
                    <>
                        <span
                            className={cn(
                                'block h-[3px] rounded-full',
                                index === current ? 'bg-accent' : done ? 'bg-brand-dark' : 'bg-divider',
                            )}
                        />
                        <span
                            className={cn(
                                'mt-2 block text-xs',
                                index === current && 'font-semibold text-ink',
                                done && 'text-brand',
                                index > current && 'text-muted',
                            )}
                        >
                            {index + 1}. {step.label}
                        </span>
                    </>
                );
                return (
                    <li key={step.label} aria-current={index === current ? 'step' : undefined}>
                        {done ? (
                            <Link to={stepUrl(index)} className="block hover:opacity-80">
                                {content}
                            </Link>
                        ) : (
                            content
                        )}
                    </li>
                );
            })}
        </ol>
    );
}