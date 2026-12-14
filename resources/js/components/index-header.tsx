import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Header } from '@/components/ui/header';
import { Input } from '@/components/ui/input';
import { __ } from '@/lib/i18n';

interface IndexHeaderProps {
    title: string;
    search: string;
    onSearch: (value: string) => void;
    onClear: () => void;
    /** Header actions after the search (the "Add" button). */
    children?: ReactNode;
    /** Rendered below the header, above the mobile search (extra filters). */
    below?: ReactNode;
}

/**
 * A listing page's header with its search box: inline on desktop, below the
 * header (and anything in `below`) on mobile.
 */
export function IndexHeader({ title, search, onSearch, onClear, children, below }: IndexHeaderProps) {
    return (
        <>
            <Header
                title={title}
                separator
                actions={
                    <>
                        <div className="hidden items-center gap-2 sm:flex">
                            <Input
                                placeholder={__('Search...')}
                                aria-label={__('Search...')}
                                value={search}
                                onChange={(event) => onSearch(event.target.value)}
                                onClear={() => onSearch('')}
                                icon={MagnifyingGlassIcon}
                                inputClassName="!input-sm w-48"
                            />
                            {search && <Button icon={XMarkIcon} onClick={onClear} className="btn-ghost btn-sm" tooltip={__('Clear search')} />}
                        </div>
                        {children}
                    </>
                }
            />

            {below}

            <div className="mb-4 sm:hidden">
                <Input
                    placeholder={__('Search...')}
                    aria-label={__('Search...')}
                    value={search}
                    onChange={(event) => onSearch(event.target.value)}
                    onClear={() => onSearch('')}
                    icon={MagnifyingGlassIcon}
                />
            </div>
        </>
    );
}
