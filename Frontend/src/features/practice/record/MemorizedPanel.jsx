// FRONTEND ONLY: no backend calls. Recording room, Memorized script: only the section's key points, as cues.
// The script itself stays hidden: you present from memory (it's kept for scoring).

import Pill from '../../groups/components/Pill';

/** `steps` and `index` come from roomSteps.js. */
export default function MemorizedPanel({ session, steps, index }) {
    const section = session.sections[steps[index].section];

    return (
        <div className="min-h-[358px] flex-1 rounded-xl bg-[#F3F2EF] px-7 py-7">
            <div className="flex items-center justify-between gap-4 border-b border-divider pb-4">
                <p className="text-xs font-semibold tracking-wide text-brand-dark uppercase">
                    {section.title} · Key points
                </p>
                <Pill tone="solid" className="bg-brand-dark text-[11px]">
                    Memorized
                </Pill>
            </div>
            <ol className="mt-5 space-y-4">
                {section.points.map((point, pointIndex) => (
                    <li key={pointIndex} className="flex items-center gap-3 text-[15px] text-ink">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-dark text-[11px] font-semibold text-white">
                            {pointIndex + 1}
                        </span>
                        {point}
                    </li>
                ))}
            </ol>
        </div>
    );
}