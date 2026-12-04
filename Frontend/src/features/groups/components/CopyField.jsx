// A read-only value with a "Copy" button, e.g. an invite link or code.

import { useState } from 'react';
import Button from '../../../components/ui/Button';

export default function CopyField({ label, value }) {
    const [copied, setCopied] = useState(false);

    async function copy() {
        await navigator.clipboard?.writeText(value);
        setCopied(true);
    }

    return (
        <div className="flex gap-2">
            <input
                readOnly
                value={value}
                aria-label={label}
                className="h-10 min-w-0 flex-1 rounded-xl border border-divider bg-white px-3 text-sm text-ink outline-none"
            />
            <Button size="sm" onClick={copy} className="h-10">
                {copied ? 'Copied' : 'Copy'}
            </Button>
        </div>
    );
}