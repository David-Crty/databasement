import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/20/solid';
import { Link } from '@inertiajs/react';

import { __ } from '@/lib/i18n';
import type { Paginated } from '@/types';

/**
 * Laravel paginator links, kept in step with the page's filters by the
 * server (`withQueryString()`). Visits preserve state and scroll. A list
 * loaded as JSON (not a page prop) pages through `onPage` instead.
 */
export function Pagination({ meta, only, onPage }: { meta: Paginated<unknown>['meta']; only?: string[]; onPage?: (page: number) => void }) {
    if (meta.last_page <= 1) {
        return null;
    }

    const [previous, ...rest] = meta.links;
    const next = rest.pop();
    const pages = rest;
    const visit = { preserveState: true, preserveScroll: true, only, onPage };

    return (
        <div className="mary-table-pagination">
            <div className="mb-4 border-t-[length:var(--border)] border-t-base-content/5" />
            <nav aria-label={__('Pagination Navigation')} className="flex items-center justify-between px-2">
                <div className="flex flex-1 justify-between sm:hidden">
                    <PageLink url={previous?.url ?? null} label={__('Previous')} visit={visit} />
                    <PageLink url={next?.url ?? null} label={__('Next')} visit={visit} />
                </div>
                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                    <p className="text-sm text-base-content/70">
                        <span>{__('Showing')}</span> <span className="font-medium">{meta.from}</span> <span>{__('to')}</span>{' '}
                        <span className="font-medium">{meta.to}</span> <span>{__('of')}</span> <span className="font-medium">{meta.total}</span>{' '}
                        <span>{__('results')}</span>
                    </p>
                    <div className="join">
                        <PageLink
                            url={previous?.url ?? null}
                            label={<ChevronLeftIcon className="h-4 w-4" />}
                            ariaLabel={__('Previous')}
                            visit={visit}
                            join
                        />
                        {pages.map((link, index) =>
                            link.active ? (
                                <span key={index} className="btn btn-active join-item btn-sm" aria-current="page">
                                    {link.label}
                                </span>
                            ) : (
                                <PageLink
                                    key={index}
                                    url={link.url}
                                    label={link.label}
                                    ariaLabel={link.page ? __('Go to page :page', { page: link.page }) : undefined}
                                    visit={visit}
                                    join
                                />
                            ),
                        )}
                        <PageLink
                            url={next?.url ?? null}
                            label={<ChevronRightIcon className="h-4 w-4" />}
                            ariaLabel={__('Next')}
                            visit={visit}
                            join
                        />
                    </div>
                </div>
            </nav>
        </div>
    );
}

function PageLink({
    url,
    label,
    ariaLabel,
    visit,
    join = false,
}: {
    url: string | null;
    label: React.ReactNode;
    ariaLabel?: string;
    visit: { preserveState: boolean; preserveScroll: boolean; only?: string[]; onPage?: (page: number) => void };
    join?: boolean;
}) {
    const className = join ? 'btn join-item btn-sm' : 'btn btn-sm';
    const { onPage, ...linkOptions } = visit;

    if (!url) {
        return (
            <span className={`${className} btn-disabled`} aria-label={ariaLabel}>
                {label}
            </span>
        );
    }

    if (onPage) {
        const page = Number(new URL(url, 'http://localhost').searchParams.get('page') ?? 1);

        return (
            <button type="button" className={className} aria-label={ariaLabel} onClick={() => onPage(page)}>
                {label}
            </button>
        );
    }

    return (
        <Link href={url} className={className} aria-label={ariaLabel} {...linkOptions}>
            {label}
        </Link>
    );
}
