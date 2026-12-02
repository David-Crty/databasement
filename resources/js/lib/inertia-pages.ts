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
    '/database-servers/create',
    '/tokens',
    '/users',
    '/settings',
    '/restores',
    '/scheduled-restores',
    '/snapshots',
    '/volumes',
];

// Pages under a prefix whose other pages are still Livewire.
// prettier-ignore
const INERTIA_PATTERNS = [
    /^\/database-servers\/[^/]+\/edit$/,
];

export function isInertiaPage(href: string): boolean {
    const path = new URL(href, 'http://localhost').pathname;

    return INERTIA_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`)) || INERTIA_PATTERNS.some((pattern) => pattern.test(path));
}
