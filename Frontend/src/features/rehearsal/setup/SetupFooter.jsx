// FRONTEND ONLY: no backend yet. The bar stuck to the bottom of every setup step: Back, Cancel,
// a hint about what comes next (or why you can't go on yet), and the main button.

import { Link } from 'react-router-dom';

/**
 * <SetupFooter back="/rehearsal/new/setup" hint="Next: Select delivery type">
 *     <Button …>Continue</Button>
 * </SetupFooter>
 * `back` is left out on the first step. Cancel goes to `cancelTo` (Live Rehearsal unless Solo Practice
 * passes its own); the draft stays saved.
 */
export default function SetupFooter({ back, backLabel = 'Back', cancelTo = '/rehearsal', hint, children }) {
    return (
        <footer className="sticky bottom-0 -mx-14 -mb-8 mt-8 flex items-center gap-4 border-t border-divider bg-canvas px-14 py-4">
            {back && (
                <Link
                    to={back}
                    className="inline-flex h-9 items-center rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-brand hover:bg-canvas"
                >
                    {backLabel}
                </Link>
            )}
            <Link to={cancelTo} className="text-sm font-semibold text-brand hover:underline">
                Cancel
            </Link>
            <span className="ml-auto text-xs text-muted">{hint}</span>
            {children}
        </footer>
    );
}