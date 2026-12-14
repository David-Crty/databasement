import { CheckIcon } from '@heroicons/react/24/solid';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

import { Field, fieldLabelId, type FieldProps } from './field';
import type { IconComponent } from './icon';
import type { SelectOption } from './select';

interface ChoicesProps extends FieldProps {
    options: SelectOption[];
    value: string[];
    onChange: (value: string[]) => void;
    placeholder?: string;
    icon?: IconComponent;
    /** Buttons joined to the right of the field (refresh, create...). */
    append?: ReactNode;
}

/**
 * A searchable multiple select: the picked
 * options as removable badges, and a filtered list under the search input.
 */
export function Choices({ label, hint, error, required, className, options, value, onChange, placeholder, icon: Icon, append }: ChoicesProps) {
    const inputId = useId();
    const listId = useId();
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    /** The option the arrow keys moved to; null is the first enabled one. */
    const [active, setActive] = useState<number | null>(null);

    const selected = value.map((id) => options.find((option) => String(option.value) === id) ?? { value: id, label: id });
    const filtered = options.filter((option) => option.label.toLowerCase().includes(query.trim().toLowerCase()));
    const activeIndex = Math.min(
        active ??
            Math.max(
                0,
                filtered.findIndex((option) => !option.disabled),
            ),
        filtered.length - 1,
    );
    const optionId = (index: number) => `${listId}-${index}`;

    const toggle = (option: SelectOption) => {
        const id = String(option.value);

        if (option.disabled && !value.includes(id)) {
            return;
        }

        onChange(value.includes(id) ? value.filter((current) => current !== id) : [...value, id]);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Escape') {
            setOpen(false);
        } else if (event.key === 'Backspace' && query === '' && value.length > 0) {
            onChange(value.slice(0, -1));
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            setActive(Math.max(0, Math.min(activeIndex + (event.key === 'ArrowDown' ? 1 : -1), filtered.length - 1)));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            const option = filtered[activeIndex];

            if (open && option) {
                toggle(option);
            }
        }
    };

    return (
        <Field label={label} hint={hint} error={error} required={required} className={className} controlId={inputId}>
            <div className="relative">
                <div className="join w-full">
                    <div className={cn('input join-item flex h-auto min-h-10 w-full flex-wrap items-center gap-1 py-1', error && '!input-error')}>
                        {Icon && <Icon className="pointer-events-none h-4 w-4 opacity-40" aria-hidden="true" />}
                        {selected.map((option) => (
                            <span key={option.value} className="badge gap-1 badge-soft badge-sm badge-primary">
                                {option.label}
                                <button
                                    type="button"
                                    className="cursor-pointer"
                                    aria-label={`${__('Remove')} ${option.label}`}
                                    onClick={() => onChange(value.filter((id) => id !== String(option.value)))}
                                >
                                    <XMarkIcon className="h-3 w-3" aria-hidden="true" />
                                </button>
                            </span>
                        ))}
                        <input
                            id={inputId}
                            role="combobox"
                            aria-expanded={open}
                            aria-controls={listId}
                            aria-activedescendant={open && filtered[activeIndex] ? optionId(activeIndex) : undefined}
                            aria-invalid={error ? true : undefined}
                            aria-label={typeof label === 'string' ? label : label ? undefined : placeholder}
                            aria-labelledby={label && typeof label !== 'string' ? fieldLabelId(inputId) : undefined}
                            className="min-w-24 flex-1"
                            value={query}
                            placeholder={value.length === 0 ? (placeholder ?? __('Search...')) : ''}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                setActive(null);
                                setOpen(true);
                            }}
                            onFocus={() => setOpen(true)}
                            onBlur={() => setOpen(false)}
                            onKeyDown={onKeyDown}
                        />
                    </div>
                    {append}
                </div>

                {open && (
                    <ul
                        id={listId}
                        role="listbox"
                        aria-multiselectable="true"
                        className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-box border border-base-300 bg-base-100 p-1 shadow-lg"
                    >
                        {filtered.length === 0 && <li className="px-3 py-2 text-sm text-base-content/50">{__('No results found.')}</li>}
                        {filtered.map((option, index) => {
                            const isSelected = value.includes(String(option.value));

                            return (
                                <li
                                    key={option.value}
                                    id={optionId(index)}
                                    role="option"
                                    aria-selected={isSelected}
                                    aria-disabled={option.disabled || undefined}
                                    className={cn(
                                        'flex items-center gap-2 rounded px-3 py-2 text-sm',
                                        option.disabled && !isSelected ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-base-200',
                                        index === activeIndex && 'bg-base-200',
                                    )}
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => toggle(option)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            toggle(option);
                                        }
                                    }}
                                >
                                    <CheckIcon className={cn('h-4 w-4 shrink-0 text-primary', !isSelected && 'invisible')} aria-hidden="true" />
                                    {option.label}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </Field>
    );
}
