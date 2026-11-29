import { useState, useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';

export default function EditableText({
    value,
    onCommit,
    as: Tag = 'span',
    className = '',
    placeholder = 'Type here...',
    multiline = false,
    disabled = false,
}) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value ?? '');
    const inputRef = useRef(null);
    const draftRef = useRef(draft);
    const lastCommittedRef = useRef(value ?? '');
    const debounceTimerRef = useRef(null);
    const cancelledRef = useRef(false);

    useEffect(() => {
        draftRef.current = draft;
    }, [draft]);

    const beginEdit = () => {
        if (disabled) return;
        cancelledRef.current = false;
        setDraft(value ?? '');
        lastCommittedRef.current = value ?? '';
        setEditing(true);
    };

    const commitAndClose = (textToSave) => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
        }
        setEditing(false);
        if (cancelledRef.current) {
            cancelledRef.current = false;
            return;
        }
        const finalVal = textToSave !== undefined ? textToSave : draftRef.current;
        if (finalVal !== lastCommittedRef.current) {
            lastCommittedRef.current = finalVal;
            onCommit(finalVal);
        }
    };

    const cancelEdit = () => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
        }
        cancelledRef.current = true;
        setDraft(lastCommittedRef.current);
        draftRef.current = lastCommittedRef.current;
        setEditing(false);
    };

    // Auto-commit on unmount only if edited and not cancelled
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
            if (!cancelledRef.current && draftRef.current !== lastCommittedRef.current) {
                onCommit(draftRef.current);
            }
        };
    }, [onCommit]);

    const triggerDebouncedAutosave = (newVal) => {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = setTimeout(() => {
            if (!cancelledRef.current && newVal !== lastCommittedRef.current) {
                lastCommittedRef.current = newVal;
                onCommit(newVal);
            }
        }, 750);
    };

    const handleBlur = () => {
        commitAndClose(draftRef.current);
    };

    const onKeyDown = (e) => {
        if (e.key === 'Enter') {
            if (!multiline) {
                e.preventDefault();
                commitAndClose(draftRef.current);
            } else if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                commitAndClose(draftRef.current);
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelEdit();
        }
    };

    // Auto-focus and size height cleanly when edit mode opens
    useEffect(() => {
        if (editing && inputRef.current) {
            inputRef.current.focus();
            try {
                inputRef.current.select();
            } catch { /* ignore selection error */ }
            if (multiline) {
                inputRef.current.style.height = 'auto';
                inputRef.current.style.height = `${Math.max(inputRef.current.scrollHeight, 44)}px`;
            }
        }
    }, [editing, multiline]);

    const handleTextareaInput = (e) => {
        const val = e.target.value;
        setDraft(val);
        triggerDebouncedAutosave(val);
        e.target.style.height = 'auto';
        e.target.style.height = `${Math.max(e.target.scrollHeight, 44)}px`;
    };

    if (editing && !disabled) {
        return (
            <span
                className="relative inline-block w-full max-w-full my-0.5 z-40 text-left"
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
            >
                {multiline ? (
                    <textarea
                        ref={inputRef}
                        value={draft}
                        onChange={handleTextareaInput}
                        onBlur={handleBlur}
                        onKeyDown={onKeyDown}
                        placeholder={placeholder}
                        rows={2}
                        className="w-full max-w-full rounded-lg px-2.5 py-1.5 outline-none border-2 border-indigo-500 bg-slate-900/95 text-white font-inherit text-base sm:text-inherit leading-relaxed shadow-[0_0_18px_rgba(99,102,241,0.35)] ring-2 ring-indigo-500/20 resize-y min-h-[52px] max-h-[300px] block"
                    />
                ) : (
                    <input
                        ref={inputRef}
                        type="text"
                        value={draft}
                        onChange={(e) => {
                            const val = e.target.value;
                            setDraft(val);
                            triggerDebouncedAutosave(val);
                        }}
                        onBlur={handleBlur}
                        onKeyDown={onKeyDown}
                        placeholder={placeholder}
                        className="w-full max-w-full rounded-lg px-2 py-1 outline-none border-2 border-indigo-500 bg-slate-900/95 text-white font-inherit text-base sm:text-inherit leading-relaxed shadow-[0_0_18px_rgba(99,102,241,0.35)] ring-2 ring-indigo-500/20 block"
                    />
                )}
                {/* Inline Editing Controls Pill */}
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-700 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 shadow-lg">
                    <span className="text-indigo-400 font-semibold px-1">Editing</span>
                    <button
                        type="button"
                        onMouseDown={(e) => {
                            e.preventDefault();
                            commitAndClose(draftRef.current);
                        }}
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                        title={multiline ? "Save (Ctrl+Enter)" : "Save (Enter)"}
                    >
                        <Check className="w-2.5 h-2.5" />
                        <span>Save</span>
                    </button>
                    <button
                        type="button"
                        onMouseDown={(e) => {
                            e.preventDefault();
                            cancelEdit();
                        }}
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        title="Cancel (Esc)"
                    >
                        <X className="w-2.5 h-2.5" />
                        <span>Cancel</span>
                    </button>
                </span>
            </span>
        );
    }

    return (
        <Tag
            className={`group/editable relative rounded-md transition-all inline-flex flex-wrap items-baseline gap-1 max-w-full min-w-0 px-0.5 ${className} ${
                disabled
                    ? 'cursor-not-allowed'
                    : 'cursor-pointer hover:ring-1 hover:ring-indigo-500/60 hover:bg-indigo-500/10'
            } ${!value ? 'opacity-60 italic' : ''}`}
            onClick={(e) => {
                if (disabled) return;
                e.stopPropagation();
                beginEdit();
            }}
            onDoubleClick={(e) => {
                if (disabled) return;
                e.stopPropagation();
                beginEdit();
            }}
            title={disabled ? "Section is locked" : "Click to edit inline"}
        >
            <span className="break-words max-w-full min-w-0">
                {value || placeholder}
            </span>
            {!disabled && (
                <span className="opacity-0 group-hover/editable:opacity-80 transition-opacity text-[10px] text-indigo-400 select-none shrink-0" title="Click to edit">
                    ✎
                </span>
            )}
        </Tag>
    );
}
