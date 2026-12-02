/**
 * Paths already served by Inertia while the Livewire pages are being ported.
 * A link to any other page must be a full page load, since a Livewire page
 * cannot answer an Inertia visit. Deleted with the last Livewire page.
 */
const INERTIA_PATHS = ['/changelog', '/volumes'];

export function isInertiaPage(href: string): boolean {
    const path = new URL(href, 'http://localhost').pathname;

    return INERTIA_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}
