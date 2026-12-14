import { useCallback, useState } from 'react';

const KEY = 'sidebar-collapsed';

function read(): boolean {
    try {
        return window.localStorage.getItem(KEY) === 'true';
    } catch {
        return false;
    }
}

/**
 * Whether the desktop sidebar is collapsed to icons, remembered per browser.
 */
export function useSidebarCollapsed(): [boolean, (collapsed: boolean) => void] {
    const [collapsed, setCollapsed] = useState(read);

    const update = useCallback((value: boolean) => {
        setCollapsed(value);

        try {
            window.localStorage.setItem(KEY, String(value));
        } catch {
            // Storage can be unavailable (private mode); the state still applies.
        }
    }, []);

    return [collapsed, update];
}
