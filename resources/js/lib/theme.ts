/**
 * The daisyUI theme, kept in this browser's localStorage under `theme` and
 * applied before paint by `layouts/_theme-init.blade.php`.
 */
export const THEMES = [
    'dark',
    'light',
    'cupcake',
    'bumblebee',
    'emerald',
    'corporate',
    'synthwave',
    'retro',
    'cyberpunk',
    'valentine',
    'halloween',
    'garden',
    'forest',
    'aqua',
    'lofi',
    'pastel',
    'fantasy',
    'wireframe',
    'black',
    'luxury',
    'dracula',
    'cmyk',
    'autumn',
    'business',
    'acid',
    'lemonade',
    'night',
    'coffee',
    'winter',
    'dim',
    'nord',
    'sunset',
] as const;

/**
 * The stored theme, else the one matching the system preference, as the
 * pre-paint script decides.
 */
export function readTheme(): string {
    let stored: string | null = null;

    try {
        stored = localStorage.getItem('theme');
    } catch {
        // Storage blocked (private mode, policy): fall back to the system.
    }

    return stored || (window.matchMedia?.('(prefers-color-scheme: light)')?.matches ? 'light' : 'dark');
}

export function writeTheme(theme: string): void {
    try {
        localStorage.setItem('theme', theme);
    } catch {
        // Storage blocked: the theme still applies to this page.
    }

    document.documentElement.setAttribute('data-theme', theme);
}
