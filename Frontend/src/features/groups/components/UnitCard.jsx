// One Unit card. Used by the Units page and the role views that list Units.

import Pill from './Pill';

/**
 * A Unit card: name, status, code, a list of label/value rows,
 * an optional top-3 box, and the buttons at the bottom. `unit.status` is the pill's text;
 * `statusTone` its colour (a Pill tone).
 *
 * <UnitCard unit={unit} rows={[['Members', 12]]} actions={<Button>Open Unit</Button>} />
 */
export default function UnitCard({ unit, rows, topThree, actions, statusTone = 'success' }) {
    return (
        <article className="flex flex-col rounded-card border border-divider bg-white p-4">
            <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg leading-tight text-ink">{unit.name}</h3>
                <Pill tone={statusTone}>{unit.status}</Pill>
            </div>
            <p className="mt-1 text-xs text-muted">{unit.ongoing ? `Ongoing · ${unit.code}` : unit.code}</p>

            <dl className="mt-3 flex flex-col gap-1.5 text-xs">
                {rows.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-3">
                        <dt className="text-muted">{label}</dt>
                        <dd className="font-semibold text-ink">{value}</dd>
                    </div>
                ))}
            </dl>

            {topThree && (
                <div className="mt-3 rounded-xl bg-canvas p-3 text-xs">
                    <p className="text-muted">Top 3 · {topThree.activity}</p>
                    <ol className="mt-1.5 flex flex-col gap-1">
                        {topThree.members.map((member, index) => (
                            <li key={member.name} className="flex justify-between gap-3">
                                <span className="text-ink">
                                    <span className="mr-2 font-semibold text-accent">{index + 1}</span>
                                    {member.name}
                                </span>
                                <span className="font-semibold text-ink tabular-nums">{member.score}</span>
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            <div className="mt-auto flex justify-between gap-2 pt-4">{actions}</div>
        </article>
    );
}