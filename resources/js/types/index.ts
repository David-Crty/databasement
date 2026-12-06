export type ToastType = 'success' | 'info' | 'warning' | 'error';

export interface Toast {
    type: ToastType;
    message: string;
    description: string | null;
}

/**
 * A new agent token and its install snippets, flashed once (App\Support\AgentInstallCommands).
 */
export interface AgentInstallCommands {
    token: string;
    envVars: string;
    dockerCompose: string;
    helm: string;
    docker: string;
}

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    isSuperAdmin: boolean;
    isDemo: boolean;
    isOAuth: boolean;
}

export interface OrganizationOption {
    id: string;
    name: string;
}

export interface OutdatedAgent {
    id: string;
    name: string;
    version: string;
}

export interface VersionStatus {
    current: string | null;
    commitHash: string | null;
    latest: string | null;
    releaseUrl: string | null;
    upToDate: boolean;
}

/**
 * Props shared with every page by HandleInertiaRequests. The keys after `auth`
 * exist only for a signed-in user inside an organization.
 */
export interface SharedProps {
    app: {
        name: string;
        locale: string;
        demoMode: boolean;
        repositoryUrl: string;
        twoFactorEnabled: boolean;
    };
    auth: { user: AuthUser | null; can: { viewUsers: boolean } };
    organization?: { current: OrganizationOption; switchable: OrganizationOption[] };
    nav?: {
        runningSnapshots: number;
        runningRestores: number;
        outdatedAgents: OutdatedAgent[];
        serverVersion: string | null;
    };
    version?: VersionStatus;
}

/**
 * Laravel's paginator as serialized by a resource collection.
 */
export interface Paginated<T> {
    data: T[];
    links: { first: string | null; last: string | null; prev: string | null; next: string | null };
    meta: {
        current_page: number;
        from: number | null;
        last_page: number;
        links: { url: string | null; label: string; page: number | null; active: boolean }[];
        path: string;
        per_page: number;
        to: number | null;
        total: number;
    };
}

export interface Sort {
    column: string;
    direction: 'asc' | 'desc';
}

/**
 * The filters of an index page as its List…Request validated them.
 */
export interface IndexFilters<V extends Record<string, string> = { search: string }> {
    values: V;
    sort: Sort;
}
