// FRONTEND ONLY: no backend yet. Drop area for a group's cover image, with a preview once one is picked.
// The file is only kept on this screen; createGroup() uploads it at the end.

import { useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '../../../lib/utils';
import FieldError from '../../../components/ui/FieldError';

const TYPES = ['image/jpeg', 'image/png'];
const MAX_BYTES = 5 * 1024 * 1024;

/** `file` is the picked File (or null); `onChange(file)` gets the new one, or null when removed. */
export default function CoverPicker({ file, onChange }) {
    const [error, setError] = useState('');
    const [dragging, setDragging] = useState(false);
    // A temporary URL for showing the picked image. Made when a file is picked, freed when it's replaced.
    const [preview, setPreview] = useState(() => (file ? URL.createObjectURL(file) : null));

    function show(next) {
        if (preview) URL.revokeObjectURL(preview);
        setPreview(next ? URL.createObjectURL(next) : null);
        onChange(next);
    }

    function take(picked) {
        if (!picked) return;
        if (!TYPES.includes(picked.type)) return setError('Use a JPG or PNG image.');
        if (picked.size > MAX_BYTES) return setError('Use an image under 5 MB.');
        setError('');
        show(picked);
    }

    return (
        <div>
            <p className="text-sm font-semibold text-ink">Cover image</p>
            {preview ? (
                <div className="mt-1.5 overflow-hidden rounded-xl border border-divider">
                    <img src={preview} alt="Cover preview" className="h-32 w-full object-cover" />
                    <div className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="truncate text-muted">{file.name}</span>
                        <button
                            type="button"
                            onClick={() => show(null)}
                            className="font-semibold text-danger hover:underline"
                        >
                            Remove
                        </button>
                    </div>
                </div>
            ) : (
                <label
                    onDragOver={(event) => {
                        event.preventDefault();
                        setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(event) => {
                        event.preventDefault();
                        setDragging(false);
                        take(event.dataTransfer.files?.[0]);
                    }}
                    className={cn(
                        'mt-1.5 flex h-32 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed text-center',
                        dragging ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:bg-canvas',
                    )}
                >
                    <ArrowUp aria-hidden="true" className="size-6 text-muted" />
                    <span className="mt-1 text-sm font-semibold text-ink">Drop your file here</span>
                    <span className="text-xs text-muted">or choose one from your computer</span>
                    <input
                        type="file"
                        accept=".jpg,.jpeg,.png"
                        className="sr-only"
                        onChange={(event) => {
                            take(event.target.files?.[0]);
                            event.target.value = '';
                        }}
                    />
                </label>
            )}
            {error ? (
                <FieldError className="mt-2">{error}</FieldError>
            ) : (
                <p className="mt-1.5 text-xs text-muted">Upload JPG or PNG, 1600 × 400 recommended.</p>
            )}
        </div>
    );
}