<?php

namespace App\Http\Middleware;

use App\Actions\Role\AssignRoleToUserAction;
use App\Actions\Role\CreateRoleAction;
use App\Enums\Ability;
use App\Models\Organization;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Silber\Bouncer\Database\Role;
use Symfony\Component\HttpFoundation\Response;

class DemoModeMiddleware
{
    public const DEMO_ROLE = 'demo';

    /**
     * Routes that demo users are not allowed to access: the account settings
     * pages and the endpoints behind them, so the shared demo account keeps
     * its credentials.
     *
     * @var array<string>
     */
    protected array $restrictedRoutesForDemo = [
        'profile.edit',
        'profile.destroy',
        'user-profile-information.update',
        'user-password.edit',
        'user-password.update',
        'two-factor.show',
        'two-factor.enable',
        'two-factor.confirm',
        'two-factor.disable',
        'two-factor.regenerate-recovery-codes',
    ];

    /**
     * Handle an incoming request.
     * In demo mode, ensure demo user exists and restrict demo users from certain routes.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! config('app.demo_mode')) {
            return $next($request);
        }

        // Ensure demo user exists when visiting login page
        if ($request->route()?->getName() === 'login') {
            $this->ensureDemoUserExists();
        }

        // Block demo users from restricted routes
        if (Auth::check() && Auth::user()->isDemo()) {
            if (in_array($request->route()?->getName(), $this->restrictedRoutesForDemo)) {
                abort(403);
            }
        }

        return $next($request);
    }

    /**
     * Create the demo user and the demo role if they don't exist, and attach
     * the user to the main org with that role. Read-only restrictions are still
     * enforced via isDemo().
     */
    protected function ensureDemoUserExists(): void
    {
        if (! Role::query()->where('name', self::DEMO_ROLE)->exists()) {
            CreateRoleAction::run(self::DEMO_ROLE, 'Demo', [
                Ability::OperateRestores->value,
                Ability::DeleteSnapshots->value,
                Ability::DownloadSnapshots->value,
            ]);
        }

        $user = User::firstOrCreate(
            ['email' => User::DEMO_EMAIL],
            [
                'name' => 'Demo User',
                'password' => bcrypt(config('app.demo_user_password')),
                'invitation_accepted_at' => now(),
            ]
        );

        $org = Organization::default();
        $user->organizations()->syncWithoutDetaching([$org->id]);
        AssignRoleToUserAction::run($user, self::DEMO_ROLE, $org);
    }
}
