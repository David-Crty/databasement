import { BookOpenIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { __ } from '@/lib/i18n';

const DOCS_URL = 'https://david-crty.github.io/databasement/';

interface CardHeadingProps {
    title: ReactNode;
    subtitle?: ReactNode;
    /** A path under the documentation site, linked as "Documentation". */
    docs?: string;
    /** Actions next to the documentation link. */
    children?: ReactNode;
}

/**
 * A card's title and actions, stacked on small screens (the Card header keeps
 * them on one row).
 */
export function CardHeading({ title, subtitle, docs, children }: CardHeadingProps) {
    return (
        <div className="flex flex-col gap-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
                <h2 className="text-xl font-bold">{title}</h2>
                {subtitle && <div className="mt-1 text-sm text-base-content/50">{subtitle}</div>}
            </div>

            {(docs || children) && (
                <div className="flex flex-wrap items-center justify-end gap-2 sm:shrink-0">
                    {docs && (
                        <Button label={__('Documentation')} icon={BookOpenIcon} href={`${DOCS_URL}${docs}`} newTab className="btn-ghost btn-sm" />
                    )}
                    {children}
                </div>
            )}
        </div>
    );
}
