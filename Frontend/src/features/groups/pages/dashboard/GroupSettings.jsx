// FRONTEND ONLY: History & settings page (/groups/:groupId/settings), Group profile section.
// The form and preview work on this screen, but "Save changes" isn't sent to the backend yet.

import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import GroupCover from '../../components/GroupCover';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

const SECTIONS = [
    { id: 'profile', label: 'Group profile' },
    { id: 'welcome', label: 'Welcome screen' },
    { id: 'access', label: 'Access and community' },
];

const CATEGORIES = ['Presentation skills', 'Public speaking', 'Debate', 'Thesis defense', 'Interviews'];

// Most characters allowed in each field.
const LIMITS = { name: 40, tagline: 120, description: 1000 };

const fieldClass =
    'w-full rounded-xl border border-divider bg-white px-4 py-3 text-sm text-ink outline-none focus:border-brand';

/** Settings sub-menu on the left, the form in the middle, a live preview on the right. */
export default function GroupSettings() {
    const [section, setSection] = useState('profile');
    const [saved, setSaved] = useState(SAMPLE_PROFILE);
    const [form, setForm] = useState(SAMPLE_PROFILE);
    const [justSaved, setJustSaved] = useState(false);

    const current = SECTIONS.find((item) => item.id === section);

    function update(field, value) {
        setForm((values) => ({ ...values, [field]: value }));
        setJustSaved(false);
    }

    function save() {
        // FRONTEND ONLY: keeps the changes on this screen only.
        setSaved(form);
        setJustSaved(true);
    }

    return (
        <div className="grid grid-cols-[220px_1fr_400px] items-start gap-4">
            <nav aria-label="Settings" className="rounded-card border border-divider bg-white p-2">
                {SECTIONS.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        aria-current={section === item.id ? 'page' : undefined}
                        onClick={() => setSection(item.id)}
                        className={cn(
                            'block w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                            section === item.id ? 'bg-brand-soft font-semibold text-brand' : 'text-ink hover:bg-canvas',
                        )}
                    >
                        {item.label}
                    </button>
                ))}
            </nav>

            {section !== 'profile' ? (
                <Panel title={current.label}>
                    <p className="mt-3 text-sm text-muted">{current.label} is still being built.</p>
                </Panel>
            ) : (
                <Panel
                    title="Group profile"
                    subtitle="How your group looks to everyone in Groups, Discover and on invites. Only the Primary Host can change it."
                >
                    <p className="mt-5 text-sm font-semibold text-ink">Cover image</p>
                    <GroupCover className="mt-2 h-44 rounded-xl" />
                    <div className="mt-3 flex items-center gap-2">
                        {/* FRONTEND ONLY: uploads aren't built yet. */}
                        <Button variant="neutral" size="sm">
                            Upload cover
                        </Button>
                        <RemoveButton />
                        <span className="ml-auto text-xs text-muted">
                            1600 × 400 px recommended · JPG or PNG · up to 5 MB
                        </span>
                    </div>

                    <div className="mt-5 flex items-center gap-4">
                        <span className="grid size-20 place-items-center rounded-2xl bg-brand text-white">
                            <GraduationCap aria-hidden="true" className="size-9" />
                        </span>
                        <div>
                            <p className="text-sm font-semibold text-ink">Group logo</p>
                            <div className="mt-2 flex gap-2">
                                <Button variant="neutral" size="sm">
                                    Upload logo
                                </Button>
                                <RemoveButton />
                            </div>
                            <p className="mt-2 text-xs text-muted">Square, at least 512 × 512 px · PNG or JPG · up to 2 MB</p>
                        </div>
                    </div>

                    <Field label="Group name" length={form.name.length} limit={LIMITS.name}>
                        <input
                            value={form.name}
                            maxLength={LIMITS.name}
                            onChange={(event) => update('name', event.target.value)}
                            className={fieldClass}
                        />
                    </Field>

                    <Field
                        label="Tagline"
                        length={form.tagline.length}
                        limit={LIMITS.tagline}
                        hint="Shown under the name on group cards and invites."
                    >
                        <input
                            value={form.tagline}
                            maxLength={LIMITS.tagline}
                            onChange={(event) => update('tagline', event.target.value)}
                            className={fieldClass}
                        />
                    </Field>

                    <Field label="Description" length={form.description.length} limit={LIMITS.description}>
                        <textarea
                            value={form.description}
                            maxLength={LIMITS.description}
                            rows={4}
                            onChange={(event) => update('description', event.target.value)}
                            className={cn(fieldClass, 'resize-none')}
                        />
                    </Field>

                    <Field label="Category">
                        <select
                            value={form.category}
                            onChange={(event) => update('category', event.target.value)}
                            className={fieldClass}
                        >
                            {CATEGORIES.map((category) => (
                                <option key={category}>{category}</option>
                            ))}
                        </select>
                    </Field>

                    <div className="mt-6 flex items-center gap-2">
                        <Button size="sm" onClick={save}>
                            Save changes
                        </Button>
                        <Button variant="neutral" size="sm" onClick={() => setForm(saved)}>
                            Discard
                        </Button>
                        <span className="ml-auto text-xs text-muted">
                            {justSaved ? 'Saved on this screen only (not sent to the backend yet)' : SAMPLE_GROUP.lastSaved}
                        </span>
                    </div>
                </Panel>
            )}

            <div>
                <p className="mb-2 text-sm font-semibold text-muted">Preview · group card</p>
                <PreviewCard profile={form} group={SAMPLE_GROUP} />
            </div>
        </div>
    );
}

/** Label, character counter, the field itself and an optional hint. */
function Field({ label, length, limit, hint, children }) {
    return (
        <label className="mt-5 block">
            <span className="flex justify-between text-sm font-semibold text-ink">
                {label}
                {limit && (
                    <span className="text-xs font-normal text-muted tabular-nums">
                        {length} / {limit}
                    </span>
                )}
            </span>
            <span className="mt-2 block">{children}</span>
            {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
        </label>
    );
}

/** Outlined red "Remove" button (FRONTEND ONLY: does nothing yet). */
function RemoveButton() {
    return (
        <button
            type="button"
            className="h-9 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-danger hover:bg-canvas"
        >
            Remove
        </button>
    );
}

/** How the group card looks to others, updated as the form changes. */
function PreviewCard({ profile, group }) {
    return (
        <article className="overflow-hidden rounded-card border border-divider bg-white">
            <GroupCover className="h-28" />
            <div className="p-4">
                <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand text-white">
                        <GraduationCap aria-hidden="true" className="size-5" />
                    </span>
                    <h3 className="truncate text-lg leading-tight text-ink">{profile.name || 'Group name'}</h3>
                </div>
                <p className="mt-3 text-sm text-muted">{profile.tagline}</p>
                <div className="mt-3 flex gap-2">
                    <Pill>{group.visibility} group</Pill>
                    <Pill>{group.memberCount} members</Pill>
                </div>
            </div>
        </article>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_GROUP = {
    visibility: 'Private',
    memberCount: 28,
    lastSaved: 'Last saved Nov 10, 2026 by Jane Cruz',
};

const SAMPLE_PROFILE = {
    name: 'ACLC Speech Center',
    tagline: 'Year-round speaking practice for ACLC students.',
    description:
        'The official practice space of the ACLC Speech Center. Rehearse with your unit, prepare for your thesis defense and get feedback from coaches. Open to ACLC College of Sta. Maria students and staff.',
    category: 'Presentation skills',
};