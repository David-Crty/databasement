<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use App\Actions\Fortify\UpdateUserPassword;
use App\Actions\Fortify\UpdateUserProfileInformation;
use App\Http\Responses\LogoutResponse;
use App\Http\Responses\PasswordUpdateResponse;
use App\Http\Responses\ProfileInformationUpdatedResponse;
use App\Models\User;
use App\Services\OAuthService;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\LogoutResponse as LogoutResponseContract;
use Laravel\Fortify\Contracts\PasswordUpdateResponse as PasswordUpdateResponseContract;
use Laravel\Fortify\Contracts\ProfileInformationUpdatedResponse as ProfileInformationUpdatedResponseContract;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(LogoutResponseContract::class, LogoutResponse::class);
        $this->app->singleton(ProfileInformationUpdatedResponseContract::class, ProfileInformationUpdatedResponse::class);
        $this->app->singleton(PasswordUpdateResponseContract::class, PasswordUpdateResponse::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureAuthentication();
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();
    }

    /**
     * Configure custom authentication logic.
     */
    private function configureAuthentication(): void
    {
        Fortify::authenticateUsing(function (Request $request) {
            if (config('oauth.only_mode')) {
                throw ValidationException::withMessages([
                    Fortify::username() => [__('Password login is disabled. Please sign in with an OAuth provider.')],
                ]);
            }

            $user = User::where('email', $request->email)->first();

            if (! $user) {
                return null;
            }

            // OAuth users must use the OAuth login button
            if ($user->isOAuth()) {
                throw ValidationException::withMessages([
                    Fortify::username() => [__('This account uses OAuth login. Please use the OAuth button below to sign in.')],
                ]);
            }

            // Standard password authentication
            if ($user->password && Hash::check($request->password, $user->password)) {
                return $user;
            }

            return null;
        });
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::createUsersUsing(CreateNewUser::class);
        Fortify::updateUserProfileInformationUsing(UpdateUserProfileInformation::class);
        Fortify::updateUserPasswordsUsing(UpdateUserPassword::class);
    }

    /**
     * Configure Fortify views: the React pages, behind the guards each one
     * had as a Blade view.
     */
    private function configureViews(): void
    {
        Fortify::loginView(function () {
            if (User::count() === 0) {
                return redirect()->route('register');
            }

            return Inertia::render('auth/login', $this->loginProps());
        });
        Fortify::twoFactorChallengeView(fn () => Inertia::render('auth/two-factor-challenge'));
        Fortify::confirmPasswordView(function () {
            // OAuth-only users have no password to confirm
            if (auth()->user()?->isOAuth()) {
                abort(403, __('Password confirmation is not available for OAuth users.'));
            }

            return Inertia::render('auth/confirm-password', ['status' => session('status')]);
        });
        Fortify::resetPasswordView(function (Request $request) {
            if (config('oauth.only_mode')) {
                abort(404);
            }

            return Inertia::render('auth/reset-password', [
                'token' => (string) $request->route('token'),
                'email' => $request->string('email')->toString(),
            ]);
        });
        Fortify::requestPasswordResetLinkView(function () {
            if (config('oauth.only_mode')) {
                abort(404);
            }

            return Inertia::render('auth/forgot-password', ['status' => session('status')]);
        });
        Fortify::verifyEmailView(fn () => Inertia::render('auth/verify-email', [
            'status' => session('status'),
            'resendUrl' => route('verification.send'),
        ]));

        Fortify::registerView(function () {
            if (User::count() > 0) {
                abort(401, __('Registration is disabled. Please contact an administrator for an invitation.'));
            }

            return Inertia::render('auth/register');
        });
    }

    /**
     * @return array{oauthOnly: bool, providers: list<array{key: string, label: string, url: string}>, canResetPassword: bool, demoCredentials: array{email: string, password: string}|null, status: string|null, error: string|null}
     */
    private function loginProps(): array
    {
        $providers = [];

        foreach (app(OAuthService::class)->getEnabledProviders() as $key => $provider) {
            $providers[] = ['key' => (string) $key, 'label' => (string) $provider['label'], 'url' => (string) $provider['url']];
        }

        return [
            'oauthOnly' => (bool) config('oauth.only_mode'),
            'providers' => $providers,
            'canResetPassword' => Route::has('password.request'),
            // The demo credentials are public: the login form comes pre-filled.
            'demoCredentials' => config('app.demo_mode')
                ? ['email' => User::DEMO_EMAIL, 'password' => (string) config('app.demo_user_password')]
                : null,
            'status' => session('status'),
            'error' => session('error'),
        ];
    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('two-factor', function (Request $request) {
            return Limit::perMinute(5)->by($request->session()->get('login.id'));
        });

        RateLimiter::for('login', function (Request $request) {
            $throttleKey = Str::transliterate(Str::lower($request->input(Fortify::username())).'|'.$request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });
    }
}
