import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { useId, useState } from 'react';

import type { IconComponent } from '@/components/ui/icon';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { Badge } from '@/components/ui/badge';

interface HookScriptEditorProps {
    title: string;
    icon: IconComponent;
    /** Classes of the header bar and of the icon chip (literal, so Tailwind finds them). */
    barClassName: string;
    chipClassName: string;
    placeholder: string;
    /** The environment variables the script receives, with what each holds. */
    variables: Record<string, string>;
    value: string;
    error?: string;
    disabled?: boolean;
    onChange: (value: string) => void;
}

/**
 * A shell script field shaped like a small code editor, with the variables
 * the script can read behind a disclosure.
 */
export function HookScriptEditor({
    title,
    icon: Icon,
    barClassName,
    chipClassName,
    placeholder,
    variables,
    value,
    error,
    disabled = false,
    onChange,
}: HookScriptEditorProps) {
    const id = useId();
    const [open, setOpen] = useState(false);

    return (
        <div className="overflow-hidden rounded-lg border border-base-300 bg-base-100">
            <div className={cn('flex items-center justify-between gap-2 border-b border-base-200 px-3 py-2', barClassName)}>
                <div className="flex min-w-0 items-center gap-2">
                    <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded', chipClassName)}>
                        <Icon className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <label htmlFor={id} className="truncate text-sm font-medium text-base-content">
                        {title}
                    </label>
                </div>
                <Badge value="#!/bin/sh" className="shrink-0 badge-ghost font-mono" />
            </div>

            <textarea
                id={id}
                rows={6}
                spellCheck={false}
                disabled={disabled}
                placeholder={placeholder}
                value={value}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={(event) => onChange(event.target.value)}
                className="w-full resize-y border-0 bg-base-200/30 p-3 font-mono text-xs leading-relaxed text-base-content focus:ring-0 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />

            <div className="border-t border-base-200 px-3 py-2">
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                    className="flex items-center gap-1 text-xs font-medium text-base-content/70 hover:text-base-content"
                >
                    <ChevronRightIcon className={cn('h-3 w-3 transition-transform', open && 'rotate-90')} aria-hidden="true" />
                    {__('Available variables')}
                </button>

                {open && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {Object.entries(variables).map(([name, description]) => (
                            <code
                                key={name}
                                title={description}
                                className="cursor-help rounded bg-base-200 px-1.5 py-0.5 font-mono text-[11px] text-base-content/70"
                            >
                                ${name}
                            </code>
                        ))}
                    </div>
                )}
            </div>

            {error && (
                <p id={`${id}-error`} className="px-3 pb-2 text-xs text-error">
                    {error}
                </p>
            )}
        </div>
    );
}
