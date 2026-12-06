<?php

namespace App\Http\Middleware;

use App\Models\Agent;
use App\Models\BackupJob;
use App\Models\Organization;
use App\Models\User;
use App\Services\CurrentOrganization;
use App\Services\VersionInfo;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Middleware;
use Laravel\Fortify\Features;
use Symfony\Component\HttpFoundation\Response;

class HandleInertiaRequests extends Middleware
{
    /**
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Browsers only expose the Web Crypto API that encrypts history state in
     * a secure context, so a plain-HTTP origin other than localhost (a LAN IP,
     * 0.0.0.0) would fail on every visit.
     */
    public function handle(Request $request, Closure $next): Response
    {
        Inertia::encryptHistory($request->secure());

        return parent::handle($request, $next);
    }

    /**
     * Every value is a closure, so a partial reload (the sidebar poll asks for
     * `nav` only) computes nothing else.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $shared = $this->shareForErrorPage($request);

        if (! $request->user() || ! app(CurrentOrganization::class)->isResolved()) {
            return $shared;
        }

        return [
            ...$shared,
            'organization' => fn () => $this->organization($request),
            'nav' => fn () => $this->nav(),
            'version' => Inertia::defer(fn () => app(VersionInfo::class)->toArray())->once(),
        ];
    }

    /**
     * The props an error page needs. None of them reads the current
     * organization, so the page still renders when those queries fail.
     *
     * @return array<string, mixed>
     */
    public function shareForErrorPage(Request $request): array
    {
        return [
            ...parent::share($request),
            'app' => fn () => $this->app(),
            'auth' => fn () => [
                'user' => $this->user($request),
                // Under `auth`, so a page's own `can` prop never shadows them.
                'can' => [
                    'viewUsers' => (bool) $request->user()?->can('viewAny', User::class),
                ],
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function app(): array
    {
        return [
            'name' => config('app.name'),
            'locale' => app()->getLocale(),
            'demoMode' => (bool) config('app.demo_mode'),
            'repositoryUrl' => config('app.github_repo'),
            'twoFactorEnabled' => Features::canManageTwoFactorAuthentication(),
        ];
    }

    /**
     * @return array{id: int, name: string, email: string, isSuperAdmin: bool, isDemo: bool, isOAuth: bool}|null
     */
    private function user(Request $request): ?array
    {
        /** @var User|null $user */
        $user = $request->user();

        if (! $user) {
            return null;
        }

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'isSuperAdmin' => $user->isSuperAdmin(),
            'isDemo' => $user->isDemo(),
            'isOAuth' => $user->isOAuth(),
        ];
    }

    /**
     * The current organization and, when the user can switch, every
     * organization they may switch to.
     *
     * @return array{current: array{id: string, name: string}, switchable: array<int, array{id: string, name: string}>}
     */
    private function organization(Request $request): array
    {
        /** @var User $user */
        $user = $request->user();
        $current = app(CurrentOrganization::class)->model();

        $query = $user->isSuperAdmin()
            ? Organization::query()
            : $user->organizations();

        $organizations = $query
            ->orderByDesc('organizations.is_default')
            ->orderBy('organizations.name')
            ->get(['organizations.id', 'organizations.name'])
            ->map(fn (Organization $organization) => ['id' => $organization->id, 'name' => $organization->name])
            ->values()
            ->all();

        return [
            'current' => ['id' => $current->id, 'name' => $current->name],
            'switchable' => $user->isSuperAdmin() || count($organizations) > 1 ? $organizations : [],
        ];
    }

    /**
     * The counters behind the sidebar badges.
     *
     * @return array{runningSnapshots: int, runningRestores: int, outdatedAgents: array<int, array{id: string, name: string, version: string}>, serverVersion: ?string}
     */
    private function nav(): array
    {
        $running = BackupJob::forCurrentOrg()->inProgress();

        return [
            'runningSnapshots' => (clone $running)->whereHas('snapshot')->count(),
            'runningRestores' => (clone $running)->whereHas('restore')->count(),
            'outdatedAgents' => Agent::query()
                ->whereNotNull('last_heartbeat_at')
                ->orderBy('name')
                ->get(['id', 'name', 'last_heartbeat_at', 'version', 'commit_hash'])
                ->filter(fn (Agent $agent) => $agent->needsUpdate())
                ->map(fn (Agent $agent) => ['id' => $agent->id, 'name' => $agent->name, 'version' => $agent->versionLabel()])
                ->values()
                ->all(),
            'serverVersion' => Agent::serverVersion(),
        ];
    }
}
