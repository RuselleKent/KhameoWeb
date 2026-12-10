// FRONTEND ONLY: no backend yet. "Set up your session", opened by New session in Solo Practice
// (/practice/new/setup/…) and Real Time Rehearsal (/rehearsal/new/setup/…). `flow` says which one it is
// (setupFlow.js). In Solo Practice it also opens from a template's Start (?template=), a criteria template's
// Use (?criteria=) or Resume on "Continue your setup" (?draft=).
// Each step is its own route inside this layout, which keeps the draft (setupDraft.js), the title,
// the step bar and the footer.

import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import SetupFooter from '../../rehearsal/setup/SetupFooter';
import { getCriteriaTemplate, getSetupDraft, getTemplateSetup } from './setup.api';
import { criteriaFromTemplate, emptyDraft, loadDraft, saveDraft, SETUP_STEPS, stepProblem, stepUrl } from './setupDraft';

export default function SetupLayout({ flow }) {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const templateId = searchParams.get('template');
    const draftId = searchParams.get('draft');
    const criteriaId = searchParams.get('criteria');
    const startFrom = templateId || draftId || criteriaId;

    // Without ?template=, ?criteria= or ?draft=, carry on with the draft saved in this tab (or start fresh).
    const [draft, setDraft] = useState(() => (startFrom ? null : (loadDraft(flow.draftKey) ?? emptyDraft())));
    const [startFailed, setStartFailed] = useState(false);

    // ?template=, ?criteria= or ?draft=: load it, start a fresh draft from it, then drop it from the address
    // so a refresh keeps your changes instead of loading it again.
    useEffect(() => {
        if (!startFrom) return undefined;
        let active = true;
        const request = templateId
            ? getTemplateSetup(templateId)
            : criteriaId
              ? getCriteriaTemplate(criteriaId).then(criteriaFromTemplate)
              : getSetupDraft(draftId);
        request
            .then((fields) => {
                if (!active) return;
                const fresh = { ...emptyDraft(), ...fields };
                saveDraft(fresh, flow.draftKey);
                setDraft(fresh);
                navigate(pathname, { replace: true });
            })
            .catch(() => active && setStartFailed(true));
        return () => {
            active = false;
        };
        // Runs once for the template or draft in the address.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [startFrom]);

    const last = pathname.split('/').filter(Boolean).pop();
    const index = Math.max(
        0,
        SETUP_STEPS.findIndex((step) => step.path === last),
    );
    const step = SETUP_STEPS[index];
    const isReview = index === SETUP_STEPS.length - 1;

    /** change({ title: 'New title' }) merges into the draft and saves it. */
    function change(update) {
        setDraft((current) => {
            const next = { ...current, ...update };
            saveDraft(next, flow.draftKey);
            return next;
        });
    }

    function next() {
        saveDraft(draft, flow.draftKey);
        navigate(stepUrl(index + 1, flow.setupUrl));
        window.scrollTo({ top: 0 });
    }

    if (startFailed) {
        return (
            <Panel className="mx-auto mt-10 max-w-[520px]">
                <Alert
                    variant="error"
                    title={templateId || criteriaId ? 'This template isn’t available' : 'This setup isn’t available'}
                >
                    It may have been deleted. You can start a new session instead.
                </Alert>
                <div className="mt-4 flex gap-2">
                    <Button
                        to={flow.setupUrl}
                        size="sm"
                        onClick={() => {
                            setStartFailed(false);
                            setDraft(emptyDraft());
                        }}
                    >
                        Start a new session
                    </Button>
                    <Button to={flow.homeUrl} variant="neutral" size="sm">
                        Back to {flow.name}
                    </Button>
                </div>
            </Panel>
        );
    }

    if (!draft) {
        return (
            <Panel className="mx-auto mt-10 max-w-[520px]">
                <p role="status" className="py-6 text-center text-sm text-muted">
                    {templateId || criteriaId ? 'Loading your template…' : 'Loading your setup…'}
                </p>
            </Panel>
        );
    }

    const problem = stepProblem(index, draft);

    return (
        <section className="flex min-h-[calc(100dvh-4rem)] flex-col">
            <title>{isReview ? 'Review · Khameo' : 'Set up your session · Khameo'}</title>

            <header className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight text-ink">
                        {isReview ? 'Review' : 'Set up your session'}
                    </h1>
                    <p className="mt-1 text-sm font-semibold text-muted">
                        {isReview ? 'Step 5 of 5 · New session' : `${flow.name} · New session`}
                    </p>
                </div>
                {!isReview && (
                    <span className="rounded-lg bg-divider/70 px-3 py-1.5 text-sm font-semibold text-muted">
                        Draft saved
                    </span>
                )}
            </header>

            <StepBar current={index} setupUrl={flow.setupUrl} />

            <div className="mt-4 flex flex-1 flex-col">
                <Outlet context={{ draft, change, flow }} />
            </div>

            {/* The review step has its own footer (Start now / Schedule). */}
            {!isReview && (
                <SetupFooter
                    back={index > 0 ? stepUrl(index - 1, flow.setupUrl) : undefined}
                    cancelTo={flow.homeUrl}
                    hint={problem ?? `Next: ${step.next}`}
                >
                    <Button size="sm" disabled={Boolean(problem)} onClick={next}>
                        Continue
                    </Button>
                </SetupFooter>
            )}
        </section>
    );
}

/** Five bars with labels. Steps already passed are links back to them. */
function StepBar({ current, setupUrl }) {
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
                            <Link to={stepUrl(index, setupUrl)} className="block hover:opacity-80">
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