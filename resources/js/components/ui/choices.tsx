import { XMarkIcon } from '@heroicons/react/24/outline';
import { useId, useState } from 'react';

import { __ } from '@/lib/i18n';

import { Field, type FieldProps } from './field';
import type { SelectOption } from './select';

interface ChoicesProps extends FieldProps {
    options: SelectOption[];
    value: string[];
    onChange: (value: string[]) => void;
    placeholder?: string;
    noResultText?: string;
}

/**
 * A searchable multiple choice, as Mary UI's `choices-offline`: the picked
 * options as removable badges, a filter box, and the matching options to
 * toggle below it.
 */
export function Choices({ label, hint, error, required, className, options, value, onChange, placeholder, noResultText }: ChoicesProps) {
    const id = useId();
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState(false);
    const labelFor = (optionValue: string) => options.find((option) => String(option.value) === optionValue)?.label ?? optionValue;
    const matching = options.filter((option) => option.label.toLowerCase().includes(search.trim().toLowerCase()));
    const toggle = (optionValue: string) =>
        onChange(value.includes(optionValue) ? value.filter((picked) => picked !== optionValue) : [...value, optionValue]);

    return (
        <Field label={label} hint={hint} error={error} required={required} className={className}>
            <div className="relative" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}>
                <div className="input flex h-auto min-h-10 w-full flex-wrap items-center gap-1 py-1">
                    {value.map((picked) => (
                        <span key={picked} className="badge gap-1 badge-soft badge-sm badge-primary">
                            {labelFor(picked)}
                            <button type="button" aria-label={`${__('Remove')} ${labelFor(picked)}`} onClick={() => toggle(picked)}>
                                <XMarkIcon className="h-3 w-3" aria-hidden="true" />
                            </button>
                        </span>
                    ))}
                    <input
                        id={id}
                        type="text"
                        role="combobox"
                        aria-expanded={open}
                        aria-controls={`${id}-options`}
                        aria-label={typeof label === 'string' ? label : placeholder}
                        className="min-w-24 flex-1"
                        placeholder={value.length === 0 ? placeholder : undefined}
                        value={search}
                        onFocus={() => setOpen(true)}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setOpen(true);
                        }}
                    />
                </div>
                {open && (
                    <ul
                        id={`${id}-options`}
                        role="listbox"
                        aria-multiselectable="true"
                        className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-box border border-base-content/10 bg-base-100 p-1 shadow-lg"
                    >
                        {matching.length === 0 ? (
                            <li className="px-3 py-2 text-sm text-base-content/60">{noResultText ?? __('No results found.')}</li>
                        ) : (
                            matching.map((option) => {
                                const optionValue = String(option.value);
                                const selected = value.includes(optionValue);

                                return (
                                    <li
                                        key={optionValue}
                                        role="option"
                                        aria-selected={selected}
                                        tabIndex={0}
                                        className={`cursor-pointer rounded px-3 py-2 text-sm hover:bg-base-200 ${selected ? 'font-semibold text-primary' : ''}`}
                                        onMouseDown={(event) => event.preventDefault()}
                                        onClick={() => toggle(optionValue)}
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                event.preventDefault();
                                                toggle(optionValue);
                                            }
                                        }}
                                    >
                                        {option.label}
                                    </li>
                                );
                            })
                        )}
                    </ul>
                )}
            </div>
        </Field>
    );
}
