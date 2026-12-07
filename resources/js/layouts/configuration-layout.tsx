import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { application, authentication, backup, notification, organizations, roles } from '@/routes/configuration';

/**
 * The Configuration header and its tabs, kept mounted while moving between
 * tabs. Set on a page with `Page.layout = configurationLayout(...)`.
 */
export default function ConfigurationLayout({ subtitle, children }: { subtitle: string; children: ReactNode }) {
    const current = new URL(usePage().url, 'http://localhost').pathname;
    const tabs = [
        { href: application.url(), label: __('Application') },
        { href: backup.url(), label: __('Backup') },
        { href: notification.url(), label: __('Notification') },
        { href: authentication.url(), label: __('Authentication') },
        { href: roles.url(), label: __('Roles') },
        { href: organizations.url(), label: __('Organizations') },
    ];

    return (
        <>
            <Header title={__('Configuration')} subtitle={subtitle} separator />

            <div role="tablist" className="tabs-border mb-6 tabs scrollbar-none flex-nowrap overflow-x-auto">
                {tabs.map((tab) => (
                    <Link
                        key={tab.href}
                        href={tab.href}
                        role="tab"
                        aria-selected={current === tab.href}
                        className={cn('tab whitespace-nowrap', current === tab.href && 'tab-active')}
                    >
                        {tab.label}
                    </Link>
                ))}
            </div>

            {children}
        </>
    );
}

/**
 * The layouts of a configuration page: the app shell, then the
 * configuration header with the page's subtitle, which may depend on its props.
 */
export function configurationLayout<P>(subtitle: (props: P) => string) {
    return (props: P) => [AppLayout, [ConfigurationLayout, { subtitle: subtitle(props) }]];
}
