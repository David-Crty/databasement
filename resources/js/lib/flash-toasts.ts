import { router } from '@inertiajs/react';
import type { Page } from '@inertiajs/core';

import { showToast } from '@/components/ui/toaster';

/**
 * Route the server's `toast` flash (App\Http\Toast) to the toaster, for the
 * first page and for every visit after it.
 */
export function listenForFlashToasts(initialPage: Page): void {
    // The first page carries no `flash` key when nothing was flashed.
    const flash = initialPage.flash as Page['flash'] | undefined;

    if (flash?.toast) {
        showToast(flash.toast);
    }

    router.on('flash', (event) => {
        if (event.detail.flash.toast) {
            showToast(event.detail.flash.toast);
        }
    });
}
