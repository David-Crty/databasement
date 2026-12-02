/**
 * Paths already served by Inertia while the Livewire pages are being ported.
 * A link to any other page must be a full page load, since a Livewire page
 * cannot answer an Inertia visit. Deleted with the last Livewire page.
 */
// One path per line, so domains ported in parallel merge cleanly.
// prettier-ignore
const INERTIA_PATHS = [
    '/agents',
    '/changelog',
    '/configuration',
    '/dashboard',
    '/tokens',
    '/users',
    '/settings',
    '/restores',
    '/scheduled-restores',
    '/snapshots',
    '/volumes',
];

/**
 * Paths served by Inertia only as such, not with everything below them (the
 * pages under them are still Livewire).
 */
// prettier-ignore
const INERTIA_EXACT_PATHS = [
    '/database-servers',
];

export function isInertiaPage(href: string): boolean {
    const path = new URL(href, 'http://localhost').pathname;

    return INERTIA_EXACT_PATHS.includes(path) || INERTIA_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}
