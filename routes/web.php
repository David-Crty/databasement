<?php

use App\Http\Controllers\Web\BackupJob\BackupJobCancellationController;
use App\Http\Controllers\Web\BackupJob\BackupJobController;
use App\Http\Controllers\Web\Changelog\ChangelogController;
use App\Http\Controllers\Web\Organization\CurrentOrganizationController;
use App\Http\Controllers\Web\Restore\RestorableSnapshotController;
use App\Http\Controllers\Web\Restore\RestoreController;
use App\Http\Controllers\Web\Restore\RestoreOwnershipStatementController;
use App\Http\Controllers\Web\Restore\RestoreTargetController;
use App\Http\Controllers\Web\ScheduledRestore\ScheduledRestoreController;
use App\Http\Controllers\Web\ScheduledRestore\ScheduledRestoreRunController;
use App\Http\Controllers\Web\Snapshot\SnapshotCommentController;
use App\Http\Controllers\Web\Snapshot\SnapshotController;
use App\Http\Controllers\Web\Snapshot\SnapshotDeletionController;
use App\Http\Controllers\Web\Snapshot\SnapshotLockController;
use App\Http\Controllers\Web\Volume\VolumeConnectionTestController;
use App\Http\Controllers\Web\Volume\VolumeController;
use App\Models\User;
use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Features;

// Liveness probe (public) — reports nothing about the deployment.
Route::get('/health', [\App\Http\Controllers\Web\HealthCheckController::class, 'up'])
    ->name('health.up');

// Deployment diagnostics: discloses host, proxy and, in debug mode, request
// headers and app config, so it requires a signed-in user.
Route::get('/health/debug', [\App\Http\Controllers\Web\HealthCheckController::class, 'debug'])
    ->middleware('auth')
    ->name('health.debug');

// Home - redirect based on auth status and user count
Route::get('/', function () {
    if (auth()->check()) {
        return redirect()->route('dashboard');
    }

    return User::count() === 0
        ? redirect()->route('register')
        : redirect()->route('login');
})->name('home');

// Invitation routes (public)
Route::get('/invitation/{token}', \App\Livewire\Auth\AcceptInvitation::class)
    ->name('invitation.accept');

// OAuth routes (public - handle their own auth state)
Route::prefix('oauth')->name('oauth.')->group(function () {
    Route::get('{provider}/redirect', [\App\Http\Controllers\Web\OAuthController::class, 'redirect'])
        ->name('redirect');
    Route::get('{provider}/callback', [\App\Http\Controllers\Web\OAuthController::class, 'callback'])
        ->name('callback');
});

// Main resources - all authenticated users can view index pages
Route::middleware(['auth'])->group(function () {
    // Dashboard
    Route::livewire('dashboard', \App\Livewire\Dashboard::class)
        ->name('dashboard');
    Route::get('changelog', [ChangelogController::class, 'index'])
        ->name('changelog');
    Route::put('current-organization', [CurrentOrganizationController::class, 'update'])
        ->name('current-organization.update');

    // Index pages - viewable by all roles
    Route::livewire('database-servers', \App\Livewire\DatabaseServer\Index::class)
        ->name('database-servers.index');
    Route::get('volumes', [VolumeController::class, 'index'])
        ->name('volumes.index');
    Route::get('snapshots', [SnapshotController::class, 'index'])
        ->name('snapshots.index');
    Route::get('restores', [RestoreController::class, 'index'])
        ->name('restores.index');
    Route::get('scheduled-restores', [ScheduledRestoreController::class, 'index'])
        ->name('scheduled-restores.index');
    Route::redirect('jobs', 'snapshots');

    // Users index - viewable by all (actions restricted in component)
    Route::livewire('users', \App\Livewire\User\Index::class)
        ->name('users.index');

    // Configuration
    Route::get('configuration', fn () => redirect()->route('configuration.application'));
    Route::livewire('configuration/application', \App\Livewire\Configuration\Application::class)
        ->name('configuration.application');
    Route::livewire('configuration/backup', \App\Livewire\Configuration\Backup::class)
        ->name('configuration.backup');
    Route::livewire('configuration/notification', \App\Livewire\Configuration\Notification::class)
        ->name('configuration.notification');
    Route::livewire('configuration/authentication', \App\Livewire\Configuration\Authentication::class)
        ->name('configuration.authentication');
    // Roles - management gated by the manage-roles ability in the component
    Route::livewire('configuration/roles', \App\Livewire\Configuration\Roles::class)
        ->name('configuration.roles');
    Route::livewire('configuration/organizations', \App\Livewire\Configuration\Organization::class)
        ->name('configuration.organizations');

    // Agents
    Route::livewire('agents', \App\Livewire\Agent\Index::class)
        ->name('agents.index');

    // API Tokens
    Route::livewire('tokens', \App\Livewire\ApiToken\Index::class)
        ->name('api-tokens.index');
});

// Snapshot download - dedicated route to avoid Livewire OOM on large files
Route::middleware(['auth'])->group(function () {
    Route::get('snapshots/{snapshot}/download', \App\Http\Controllers\Web\SnapshotDownloadController::class)
        ->name('snapshots.download');
});

// Adminer database browser (excluded from CSRF in bootstrap/app.php)
Route::any('/adminer', \App\Http\Controllers\Web\AdminerController::class)
    ->middleware('auth')
    ->name('adminer');

// Action routes - authorization handled by Policies in components
Route::middleware(['auth'])->group(function () {
    // Database Servers
    Route::livewire('database-servers/create', \App\Livewire\DatabaseServer\Create::class)
        ->name('database-servers.create');
    Route::livewire('database-servers/{server}', \App\Livewire\DatabaseServer\Show::class)
        ->name('database-servers.show');
    Route::livewire('database-servers/{server}/edit', \App\Livewire\DatabaseServer\Edit::class)
        ->name('database-servers.edit');

    // Volumes
    Route::get('volumes/create', [VolumeController::class, 'create'])
        ->name('volumes.create');
    Route::post('volumes', [VolumeController::class, 'store'])
        ->middleware('demo.readonly')
        ->name('volumes.store');
    Route::get('volumes/{volume}/edit', [VolumeController::class, 'edit'])
        ->name('volumes.edit');
    Route::put('volumes/{volume}', [VolumeController::class, 'update'])
        ->middleware('demo.readonly')
        ->name('volumes.update');
    Route::delete('volumes/{volume}', [VolumeController::class, 'destroy'])
        ->name('volumes.destroy');
    Route::post('volume-connection-tests', [VolumeConnectionTestController::class, 'store'])
        ->name('volume-connection-tests.store');

    // Snapshots, restores and their jobs
    Route::delete('snapshots/{snapshot}', [SnapshotController::class, 'destroy'])
        ->name('snapshots.destroy');
    Route::put('snapshots/{snapshot}/comment', [SnapshotCommentController::class, 'update'])
        ->name('snapshots.comment.update');
    Route::post('snapshots/{snapshot}/lock', [SnapshotLockController::class, 'store'])
        ->name('snapshots.lock.store');
    Route::delete('snapshots/{snapshot}/lock', [SnapshotLockController::class, 'destroy'])
        ->name('snapshots.lock.destroy');
    Route::get('snapshot-deletions/create', [SnapshotDeletionController::class, 'create'])
        ->name('snapshot-deletions.create');
    Route::post('snapshot-deletions', [SnapshotDeletionController::class, 'store'])
        ->name('snapshot-deletions.store');
    Route::get('backup-jobs/{backupJob}', [BackupJobController::class, 'show'])
        ->name('backup-jobs.show');
    Route::post('backup-jobs/{backupJob}/cancellation', [BackupJobCancellationController::class, 'store'])
        ->name('backup-jobs.cancellation.store');
    Route::post('restores', [RestoreController::class, 'store'])
        ->name('restores.store');
    Route::delete('restores/{restore}', [RestoreController::class, 'destroy'])
        ->name('restores.destroy');
    Route::get('restorable-snapshots', [RestorableSnapshotController::class, 'index'])
        ->name('restorable-snapshots.index');
    Route::get('restorable-snapshots/{snapshot}', [RestorableSnapshotController::class, 'show'])
        ->name('restorable-snapshots.show');
    Route::get('restore-targets/{databaseServer}', [RestoreTargetController::class, 'show'])
        ->name('restore-targets.show');
    Route::get('restore-ownership-statements', [RestoreOwnershipStatementController::class, 'index'])
        ->name('restore-ownership-statements.index');
    Route::post('scheduled-restores', [ScheduledRestoreController::class, 'store'])
        ->name('scheduled-restores.store');
    Route::put('scheduled-restores/{scheduledRestore}', [ScheduledRestoreController::class, 'update'])
        ->name('scheduled-restores.update');
    Route::delete('scheduled-restores/{scheduledRestore}', [ScheduledRestoreController::class, 'destroy'])
        ->name('scheduled-restores.destroy');
    Route::post('scheduled-restores/{scheduledRestore}/runs', [ScheduledRestoreRunController::class, 'store'])
        ->name('scheduled-restores.runs.store');

    // Agents
    Route::livewire('agents/create', \App\Livewire\Agent\Create::class)
        ->name('agents.create');
    Route::livewire('agents/{agent}/edit', \App\Livewire\Agent\Edit::class)
        ->name('agents.edit');

    // User management
    Route::livewire('users/create', \App\Livewire\User\Create::class)
        ->name('users.create');
    Route::livewire('users/{user}/edit', \App\Livewire\User\Edit::class)
        ->name('users.edit');
});

// Settings - all authenticated users
Route::middleware(['auth'])->group(function () {
    Route::redirect('settings', 'settings/profile');

    Route::livewire('settings/profile', \App\Livewire\Settings\Profile::class)
        ->name('profile.edit');
    Route::livewire('settings/password', \App\Livewire\Settings\Password::class)
        ->name('user-password.edit');
    Route::livewire('settings/preferences', \App\Livewire\Settings\Preferences::class)
        ->name('preferences.edit');

    Route::livewire('settings/two-factor', \App\Livewire\Settings\TwoFactor::class)
        ->middleware(
            when(
                Features::canManageTwoFactorAuthentication()
                    && Features::optionEnabled(Features::twoFactorAuthentication(), 'confirmPassword'),
                ['password.confirm'],
                [],
            ),
        )
        ->name('two-factor.show');
});
