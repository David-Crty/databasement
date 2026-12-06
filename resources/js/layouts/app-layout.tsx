import {
    ArchiveBoxIcon,
    ArrowUturnLeftIcon,
    Bars3Icon,
    CalendarIcon,
    ChevronDoubleLeftIcon,
    ChevronDoubleRightIcon,
    CircleStackIcon,
    ClockIcon,
    Cog6ToothIcon,
    CpuChipIcon,
    DocumentTextIcon,
    EyeIcon,
    HomeIcon,
    KeyIcon,
    NewspaperIcon,
    PaintBrushIcon,
    PowerIcon,
    ServerStackIcon,
    ShieldCheckIcon,
    UserIcon,
    UsersIcon,
} from '@heroicons/react/24/outline';
import { Deferred, Link, router, usePage, usePoll } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';

import { AppBrand } from '@/components/app-brand';
import { GithubIcon } from '@/components/github-icon';
import { OrganizationSwitcher } from '@/components/organization-switcher';
import { OutdatedAgentsPopover } from '@/components/outdated-agents-popover';
import { VersionStatus } from '@/components/version-status';
import { Alert } from '@/components/ui/alert';
import { Menu, MenuItem, MenuSeparator, MenuSub } from '@/components/ui/menu';
import { Toaster } from '@/components/ui/toaster';
import { useSidebarCollapsed } from '@/hooks/use-sidebar-collapsed';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { changelog, dashboard, logout } from '@/routes';
import { index as agents } from '@/routes/agents';
import { index as apiTokens } from '@/routes/api-tokens';
import { application as configuration } from '@/routes/configuration';
import { index as databaseServers } from '@/routes/database-servers';
import { edit as preferences } from '@/routes/preferences';
import { edit as profile } from '@/routes/profile';
import { index as restores } from '@/routes/restores';
import { index as scheduledRestores } from '@/routes/scheduled-restores';
import { ui as apiDocs } from '@/routes/scramble/docs';
import { index as snapshots } from '@/routes/snapshots';
import { show as twoFactor } from '@/routes/two-factor';
import { edit as userPassword } from '@/routes/user-password';
import { index as users } from '@/routes/users';
import { index as volumes } from '@/routes/volumes';

const NAV_POLL_MS = 5000;

/**
 * The signed-in shell: sidebar (a drawer below `lg`), demo banner, footer and
 * toaster. Set on a page with `Page.layout = (page) => <AppLayout>{page}</AppLayout>`.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage();
    const user = props.auth.user;
    const [collapsed, setCollapsed] = useSidebarCollapsed();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [drawerUrl, setDrawerUrl] = useState(url);

    if (drawerUrl !== url) {
        setDrawerUrl(url);
        setDrawerOpen(false);
    }

    usePoll(NAV_POLL_MS, { only: ['nav'] });

    const isActive = (href: string) => {
        const path = new URL(href, 'http://localhost').pathname;
        const current = new URL(url, 'http://localhost').pathname;

        return current === path || (path !== '/' && current.startsWith(`${path}/`));
    };

    const item = (href: string, title: string, icon: typeof HomeIcon, extra: Partial<Parameters<typeof MenuItem>[0]> = {}) => (
        <MenuItem title={title} icon={icon} href={href} active={isActive(href)} {...extra} />
    );

    const nav = props.nav;
    const switchable = props.organization?.switchable ?? [];
    const expand = () => setCollapsed(false);

    return (
        <div className="min-h-screen">
            {/* Navbar, mobile only */}
            <div className="sticky top-0 z-10 border-b-[length:var(--border)] border-base-content/10 bg-base-100 lg:hidden">
                <div className="mx-auto flex max-w-screen-2xl items-center px-6 py-3">
                    <div className="flex flex-1 items-center">
                        <AppBrand />
                    </div>
                    <label htmlFor="main-drawer" className="me-3 cursor-pointer lg:hidden" aria-label={__('Menu')}>
                        <Bars3Icon className="h-5 w-5" aria-hidden="true" />
                    </label>
                </div>
            </div>

            <main className="mx-auto w-full max-w-screen-2xl">
                <div className="drawer lg:drawer-open">
                    <input
                        id="main-drawer"
                        type="checkbox"
                        className="drawer-toggle"
                        checked={drawerOpen}
                        onChange={(event) => setDrawerOpen(event.target.checked)}
                    />
                    <div className="drawer-content mx-auto w-full p-5 max-md:p-3 lg:px-10 lg:py-5">
                        {props.app.demoMode && user?.isDemo && (
                            <Alert
                                title={__("You're in demo mode. Some data modifications are disabled.")}
                                icon={EyeIcon}
                                className="mb-4 alert-warning"
                            />
                        )}

                        {children}

                        <Footer />
                    </div>

                    <div className="drawer-side z-20 lg:z-auto">
                        <label htmlFor="main-drawer" aria-label={__('Close')} className="drawer-overlay" />
                        <nav
                            aria-label={__('Main')}
                            className={cn(
                                'flex h-screen flex-col overflow-x-hidden overflow-y-auto bg-base-100 !transition-all !duration-100 ease-out lg:bg-inherit',
                                collapsed
                                    ? 'w-[62px] [&_.display-when-collapsed]:!block [&_.hidden-when-collapsed]:!hidden [&_.sidebar-hideable]:!hidden [&_.sidebar-label]:!sr-only [&>*_summary::after]:!hidden'
                                    : 'w-[270px] [&_.display-when-collapsed]:!hidden [&_.hidden-when-collapsed]:!block [&_.sidebar-hideable]:!block [&>*_summary::after]:!block',
                            )}
                        >
                            <div className="flex-1">
                                <div className="flex h-full flex-col">
                                    <AppBrand className="px-5 pt-4" />

                                    {props.organization && switchable.length > 0 && (
                                        <div className="px-4 pt-3">
                                            <OrganizationSwitcher current={props.organization.current} organizations={switchable} onExpand={expand} />
                                        </div>
                                    )}

                                    <Menu className="flex-1">
                                        <MenuSeparator />
                                        {item(dashboard.url(), __('Dashboard'), HomeIcon)}
                                        {item(databaseServers.url(), __('Database Servers'), ServerStackIcon)}
                                        {item(snapshots.url(), __('Snapshots'), ArchiveBoxIcon, runningBadge(nav?.runningSnapshots))}
                                        <MenuSub
                                            title={__('Restores')}
                                            icon={ArrowUturnLeftIcon}
                                            active={isActive(restores.url()) || isActive(scheduledRestores.url())}
                                            onToggle={expand}
                                        >
                                            {item(restores.url(), __('History'), ClockIcon, runningBadge(nav?.runningRestores))}
                                            {item(scheduledRestores.url(), __('Scheduled'), CalendarIcon)}
                                        </MenuSub>
                                        {item(volumes.url(), __('Volumes'), CircleStackIcon)}
                                        {props.auth.can.viewUsers && item(users.url(), __('Users'), UsersIcon)}
                                        {item(agents.url(), __('Agents'), CpuChipIcon, {
                                            iconClassName: nav?.outdatedAgents.length ? 'text-warning' : undefined,
                                            trailing: nav?.outdatedAgents.length ? (
                                                <OutdatedAgentsPopover agents={nav.outdatedAgents} serverVersion={nav.serverVersion} />
                                            ) : undefined,
                                        })}
                                        <MenuSeparator />
                                        {item(configuration.url(), __('Configuration'), Cog6ToothIcon, {
                                            active: isActive(parentPath(configuration.url())),
                                        })}
                                        {item(changelog.url(), __('Changelog'), NewspaperIcon)}
                                        <MenuItem title={__('API Docs')} icon={DocumentTextIcon} href={apiDocs.url()} external />
                                        {item(apiTokens.url(), __('API Tokens'), KeyIcon)}
                                    </Menu>

                                    {user && (
                                        <Menu className="mt-auto">
                                            <MenuSub title={user.name} icon={UserIcon} onToggle={expand}>
                                                {item(preferences.url(), __('Preferences'), PaintBrushIcon)}
                                                {!user.isDemo && item(profile.url(), __('Profile'), UserIcon)}
                                                {!user.isDemo && !user.isOAuth && item(userPassword.url(), __('Password'), KeyIcon)}
                                                {!user.isDemo &&
                                                    !user.isOAuth &&
                                                    props.app.twoFactorEnabled &&
                                                    item(twoFactor.url(), __('Two-Factor Auth'), ShieldCheckIcon)}
                                                <li>
                                                    <button
                                                        type="button"
                                                        className="btn my-0.5 w-full btn-ghost"
                                                        onClick={() => router.post(logout.url())}
                                                    >
                                                        <PowerIcon className="h-5 w-5" aria-hidden="true" />
                                                        <span className="sidebar-label">{__('Logout')}</span>
                                                    </button>
                                                </li>
                                            </MenuSub>
                                        </Menu>
                                    )}
                                </div>
                            </div>

                            <Menu className="hidden lg:block">
                                <MenuItem
                                    title={__('Collapse')}
                                    icon={collapsed ? ChevronDoubleRightIcon : ChevronDoubleLeftIcon}
                                    onClick={() => setCollapsed(!collapsed)}
                                />
                            </Menu>
                        </nav>
                    </div>
                </div>
            </main>

            <Toaster />
        </div>
    );
}

function parentPath(path: string): string {
    return path.replace(/\/[^/]+$/, '');
}

function runningBadge(count: number | undefined) {
    return count ? { badge: count, badgeClassName: 'badge-warning badge-soft' } : {};
}

function Footer() {
    const { props } = usePage();
    const repositoryUrl = props.app.repositoryUrl;
    const repository = repositoryUrl.replace('https://', '').replace(/\/$/, '');

    return (
        <footer className="mt-12 border-t border-base-300 py-6">
            <div className="flex flex-col items-center gap-4 text-sm text-base-content/60">
                <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
                    <span>
                        Made with <span className="text-error">&#10084;</span> by{' '}
                        <a href="https://crty.dev" target="_blank" rel="noopener" className="link link-hover">
                            David-Crty
                        </a>
                    </span>
                    <a href={repositoryUrl} target="_blank" rel="noopener" className="flex link items-center gap-1 link-hover">
                        <GithubIcon className="h-4 w-4" />
                        {repository}
                    </a>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                    <a href="https://david-crty.github.io/databasement/" target="_blank" rel="noopener" className="link link-hover">
                        Documentation
                    </a>
                    <Link href={changelog.url()} className="link link-hover">
                        {__('Changelog')}
                    </Link>
                    <a href={`${repositoryUrl}/issues/new`} target="_blank" rel="noopener" className="link link-hover">
                        {__('Report an issue')}
                    </a>
                    <a href={`${repositoryUrl}/blob/main/LICENSE`} target="_blank" rel="noopener" className="link link-hover">
                        MIT License
                    </a>
                    <Deferred data="version" fallback={<span className="h-4 w-12 skeleton" />}>
                        {props.version && <VersionStatus status={props.version} repositoryUrl={repositoryUrl} />}
                    </Deferred>
                </div>
            </div>
        </footer>
    );
}
