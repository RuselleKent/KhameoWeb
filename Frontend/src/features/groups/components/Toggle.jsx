// On/off switch.

import { cn } from '../../../lib/utils';

/** <Toggle checked={on} onChange={setOn} label="Topic & Audience Alignment" disabled={saving} /> */
export default function Toggle({ checked, onChange, label, disabled = false }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={cn(
                'relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60',
                checked ? 'bg-brand' : 'bg-divider',
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform',
                    checked && 'translate-x-5',
                )}
            />
        </button>
    );
}
