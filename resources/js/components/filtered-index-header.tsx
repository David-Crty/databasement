import { FunnelIcon, MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Header } from '@/components/ui/header';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

export interface FilterSelect {
    key: string;
    /** The label of the stacked select on a phone. */
    label: string;
    placeholder: string;
    options: SelectOption[];
    value: string;
    /** Width of the inline select (`w-40`). */
    className?: string;
    /** Placeholder of the inline select on a tablet, when shorter. */
    compactPlaceholder?: string;
    /** Placeholder of the labelled select on a phone, when different. */
    stackedPlaceholder?: string;
}

interface FilteredIndexHeaderProps {
    title: string;
    search: string;
    onSearch: (value: string) => void;
    selects: FilterSelect[];
    onSelect: (key: string, value: string) => void;
    hasFilters: boolean;
    onClear: () => void;
    /** Header actions after the filters (the "New" button). */
    children?: ReactNode;
}

/**
 * The header of a listing filtered by a search and several selects: inline
 * from `lg`, below the header under that, with the selects folded behind a
 * "Filters" button on a phone.
 */
export function FilteredIndexHeader({ title, search, onSearch, selects, onSelect, hasFilters, onClear, children }: FilteredIndexHeaderProps) {
    const [showFilters, setShowFilters] = useState(false);
    const searchInput = (className?: string) => (
        <Input
            placeholder={__('Search...')}
            aria-label={__('Search...')}
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            onClear={() => onSearch('')}
            icon={MagnifyingGlassIcon}
            inputClassName={className}
        />
    );
    const inlineSelects = (compact: boolean) =>
        selects.map((select) => (
            <Select
                key={select.key}
                aria-label={select.label}
                placeholder={compact ? (select.compactPlaceholder ?? select.placeholder) : select.placeholder}
                options={select.options}
                value={select.value}
                onChange={(event) => onSelect(select.key, event.target.value)}
                selectClassName={cn('!select-sm', select.className)}
            />
        ));
    const clearButton = hasFilters && <Button icon={XMarkIcon} onClick={onClear} className="btn-ghost btn-sm" tooltip={__('Clear filters')} />;

    return (
        <>
            <Header
                title={title}
                separator
                actions={
                    <>
                        <div className="hidden items-center gap-2 lg:flex">
                            {searchInput('!input-sm w-48')}
                            {inlineSelects(false)}
                            {clearButton}
                        </div>
                        {children}
                    </>
                }
            />

            <div className="mb-4 lg:hidden">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="w-full sm:w-auto">{searchInput('sm:!input-sm')}</div>
                    <Button
                        label={__('Filters')}
                        icon={FunnelIcon}
                        aria-expanded={showFilters}
                        onClick={() => setShowFilters((shown) => !shown)}
                        className={cn('w-full justify-start btn-ghost btn-sm sm:hidden', showFilters && 'btn-active')}
                    />
                    <div className="hidden flex-wrap items-center gap-2 sm:flex">
                        {inlineSelects(true)}
                        {clearButton}
                    </div>
                </div>
                {showFilters && (
                    <div className="mt-3 space-y-3 sm:hidden">
                        {selects.map((select) => (
                            <Select
                                key={select.key}
                                label={select.label}
                                placeholder={select.stackedPlaceholder ?? select.placeholder}
                                options={select.options}
                                value={select.value}
                                onChange={(event) => onSelect(select.key, event.target.value)}
                            />
                        ))}
                        {hasFilters && <Button label={__('Clear filters')} icon={XMarkIcon} onClick={onClear} className="btn-ghost btn-sm" />}
                    </div>
                )}
            </div>
        </>
    );
}
