// FRONTEND ONLY: no backend calls. Recording room, Practice question: one question at a time, answered out loud.
// The hint stays hidden until asked for ("Hint"), so the answer is your own first.

import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { cn } from '../../../lib/utils';

/** `steps` and `index` come from roomSteps.js. A new question starts with its hint hidden again. */
export default function QuestionPanel({ session, index }) {
    const question = session.questions[index];
    return <Question key={question.id} question={question} number={index + 1} />;
}

function Question({ question, number }) {
    const [hintShown, setHintShown] = useState(false);

    return (
        <div className="flex min-h-[358px] flex-1 flex-col rounded-xl bg-[#F3F2EF] px-7 py-7">
            <div className="grid grid-cols-3 items-center">
                <p className="text-xs font-semibold tracking-wide text-brand-dark uppercase">Start anywhere</p>
                <p className="text-center text-xs tracking-wide text-muted uppercase">
                    Question {String(number).padStart(2, '0')}
                </p>
                {question.hint ? (
                    <button
                        type="button"
                        onClick={() => setHintShown(!hintShown)}
                        aria-expanded={hintShown}
                        className={cn(
                            'ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] text-muted',
                            hintShown ? 'bg-divider' : 'border border-line bg-white hover:bg-canvas',
                        )}
                    >
                        <Lightbulb aria-hidden="true" className="size-4" />
                        {hintShown ? 'Hide hint' : 'Hint'}
                    </button>
                ) : (
                    <span />
                )}
            </div>

            <h3 className="mt-6 text-[28px] leading-[1.25] text-ink">{question.text}</h3>

            {hintShown && (
                <div role="note" className="mt-6 max-w-[360px] rounded-lg bg-accent-soft px-4 py-4">
                    <p className="text-[13px] font-semibold text-[#B84A0F]">Hint</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink">{question.hint}</p>
                </div>
            )}

            <p className="mt-auto pt-6 text-xs text-muted">
                Answer in your own words.{question.hint && ' Tap Hint if you get stuck.'}
            </p>
        </div>
    );
}
