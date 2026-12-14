import type { ResolvedComponent as ReactComponent } from '@inertiajs/react';

const pages = import.meta.glob<{ default: ReactComponent }>('../pages/**/*.tsx');

/**
 * `volume/index` resolves to `pages/volume/index.tsx`, the name the controller
 * passes to `Inertia::render()`.
 */
export async function resolvePage(name: string): Promise<ReactComponent> {
    const page = pages[`../pages/${name}.tsx`];

    if (!page) {
        throw new Error(`Inertia page not found: ${name}`);
    }

    return (await page()).default;
}
