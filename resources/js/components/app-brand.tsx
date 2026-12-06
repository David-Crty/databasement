import { Link } from '@inertiajs/react';

import { cn } from '@/lib/cn';
import { home } from '@/routes';

import { LogoIcon } from './logo-icon';

export function AppBrand({ className }: { className?: string }) {
    return (
        <Link href={home.url()} aria-label="Databasement">
            <div className={cn('hidden-when-collapsed', className)}>
                <div className="flex w-fit items-center gap-3">
                    <LogoIcon className="h-10 w-10" />
                    <span className="me-3 bg-gradient-to-r from-cyan-400 via-purple-500 to-purple-600 bg-clip-text font-bold tracking-wider text-transparent uppercase drop-shadow-[0_0_10px_rgba(6,182,212,0.3)]">
                        Databasement
                    </span>
                </div>
            </div>
            <div className="display-when-collapsed mx-5 mt-5 mb-1 hidden h-[28px]">
                <LogoIcon className="h-7 w-7" />
            </div>
        </Link>
    );
}
