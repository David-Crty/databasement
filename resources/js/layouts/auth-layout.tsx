import type { ReactNode } from 'react';

import { AppBrand } from '@/components/app-brand';
import { Toaster } from '@/components/ui/toaster';

/**
 * The guest shell (login, registration, password reset, invitation): the
 * brand above a narrow centred column. Set with `Page.layout = AuthLayout`.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
            <div className="flex w-full max-w-sm flex-col gap-2">
                <div className="flex flex-col items-center gap-2 font-medium">
                    <AppBrand />
                </div>
                <div className="flex flex-col gap-6">{children}</div>
            </div>
            <Toaster />
        </div>
    );
}
