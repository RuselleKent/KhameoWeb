// FRONTEND ONLY: no backend yet. Copies text to the clipboard and says "Copied" for a moment.

import { useCallback, useEffect, useState } from 'react';

const SHOW_MS = 2000;

/** const [copied, copy] = useCopy(); copy('https://…') */
export default function useCopy() {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return undefined;
        const timer = setTimeout(() => setCopied(false), SHOW_MS);
        return () => clearTimeout(timer);
    }, [copied]);

    const copy = useCallback(async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
        } catch {
            // Clipboard blocked (no HTTPS or no permission): show the text so it can be copied by hand.
            window.prompt('Copy this link:', text);
        }
    }, []);

    return [copied, copy];
}