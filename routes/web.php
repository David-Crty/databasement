<?php

use App\Http\Controllers\Web\Agent\AgentController;
use App\Http\Controllers\Web\Agent\AgentTokenController;
use App\Http\Controllers\Web\ApiToken\ApiTokenController;
use App\Http\Controllers\Web\Auth\InvitationController;
use App\Http\Controllers\Web\BackupJob\BackupJobCancellationController;
use App\Http\Controllers\Web\BackupJob\BackupJobController;
use App\Http\Controllers\Web\Changelog\ChangelogController;
use App\Http\Controllers\Web\Configuration\ApplicationConfigurationController;
use App\Http\Controllers\Web\Configuration\AuthenticationConfigurationController;
use App\Http\Controllers\Web\Configuration\BackupConfigurationController;
use App\Http\Controllers\Web\Configuration\BackupScheduleController;
use App\Http\Controllers\Web\Configuration\CronDescriptionController;
use App\Http\Controllers\Web\Configuration\CrossOrganizationServerVisitController;
use App\Http\Controllers\Web\Configuration\NotificationChannelController;
use App\Http\Controllers\Web\Configuration\NotificationChannelTestController;
use App\Http\Controllers\Web\Configuration\OrganizationController;
use App\Http\Controllers\Web\Configuration\OrganizationMergeController;
use App\Http\Controllers\Web\Configuration\RoleController;
use App\Http\Controllers\Web\Configuration\SnapshotCleanupController;
use App\Http\Controllers\Web\Configuration\SnapshotFileVerificationController;
use App\Http\Controllers\Web\Dashboard\DashboardController;
use App\Http\Controllers\Web\DatabaseServer\DatabaseDiscoveryController;
use App\Http\Controllers\Web\DatabaseServer\DatabaseServerAdminerSessionController;
use App\Http\Controllers\Web\DatabaseServer\DatabaseServerBackupController;
use App\Http\Controllers\Web\DatabaseServer\DatabaseServerBackupDatabaseController;
use App\Http\Controllers\Web\DatabaseServer\DatabaseServerBackupStatusController;
use App\Http\Controllers\Web\DatabaseServer\DatabaseServerConnectionStatusController;
use App\Http\Controllers\Web\DatabaseServer\DatabaseServerConnectionTestController;
use App\Http\Controllers\Web\DatabaseServer\DatabaseServerController;
use App\Http\Controllers\Web\DatabaseServer\DumpCommandPreviewController;
use App\Http\Controllers\Web\DatabaseServer\SshConnectionTestController;
use App\Http\Controllers\Web\DatabaseServer\SshKeyController;
use App\Http\Controllers\Web\Organization\CurrentOrganizationController;
use App\Http\Controllers\Web\Restore\RestorableSnapshotController;
use App\Http\Controllers\Web\Restore\RestoreController;
use App\Http\Controllers\Web\Restore\RestoreOwnershipStatementController;
use App\Http\Controllers\Web\Restore\RestoreTargetController;
use App\Http\Controllers\Web\ScheduledRestore\ScheduledRestoreController;
use App\Http\Controllers\Web\ScheduledRestore\ScheduledRestoreRunController;
use App\Http\Controllers\Web\Settings\PasswordController;
use App\Http\Controllers\Web\Settings\PreferencesController;
use App\Http\Controllers\Web\Settings\ProfileController;
use App\Http\Controllers\Web\Settings\TwoFactorController;
use App\Http\Controllers\Web\Snapshot\SnapshotCommentController;
use App\Http\Controllers\Web\Snapshot\SnapshotController;
use App\Http\Controllers\Web\Snapshot\SnapshotDeletionController;
use App\Http\Controllers\Web\Snapshot\SnapshotLockController;
use App\Http\Controllers\Web\User\UserController;
use App\Http\Controllers\Web\User\UserInvitationLinkController;
use App\Http\Controllers\Web\User\UserMembershipController;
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
Route::get('/invitation/{token}', [InvitationController::class, 'show'])
    ->name('invitation.accept');
Route::put('/invitation/{token}', [InvitationController::class, 'update'])
    ->name('invitation.update');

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
    Route::get('dashboard', [DashboardController::class, 'index'])
        ->name('dashboard');
    Route::get('changelog', [ChangelogController::class, 'index'])
        ->name('changelog');
    Route::put('current-organization', [CurrentOrganizationController::class, 'update'])
        ->name('current-organization.update');

    // Index pages - viewable by all roles
    Route::get('database-servers', [DatabaseServerController::class, 'index'])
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

    // Users index - gated by manage-users
    Route::get('users', [UserController::class, 'index'])
        ->name('users.index');

    // Configuration - every tab is viewable by every member; the requests gate each change
    Route::get('configuration', fn () => redirect()->route('configuration.application'));
    Route::get('configuration/application', [ApplicationConfigurationController::class, 'edit'])
        ->name('configuration.application');
    Route::put('configuration/application', [ApplicationConfigurationController::class, 'update'])
        ->name('configuration.application.update');
    Route::get('configuration/backup', [BackupConfigurationController::class, 'edit'])
        ->name('configuration.backup');
    Route::put('configuration/backup', [BackupConfigurationController::class, 'update'])
        ->name('configuration.backup.update');
    Route::post('configuration/backup/schedules', [BackupScheduleController::class, 'store'])
        ->name('backup-schedules.store');
    Route::put('configuration/backup/schedules/{schedule}', [BackupScheduleController::class, 'update'])
        ->name('backup-schedules.update');
    Route::delete('configuration/backup/schedules/{schedule}', [BackupScheduleController::class, 'destroy'])
        ->name('backup-schedules.destroy');
    Route::post('configuration/backup/snapshot-cleanups', [SnapshotCleanupController::class, 'store'])
        ->name('snapshot-cleanups.store');
    Route::post('configuration/backup/snapshot-file-verifications', [SnapshotFileVerificationController::class, 'store'])
        ->name('snapshot-file-verifications.store');
    Route::get('cron-description', [CronDescriptionController::class, 'show'])
        ->name('cron-description.show');
    Route::get('configuration/notification', [NotificationChannelController::class, 'index'])
        ->name('configuration.notification');
    Route::post('configuration/notification/channels', [NotificationChannelController::class, 'store'])
        ->name('notification-channels.store');
    Route::put('configuration/notification/channels/{channel}', [NotificationChannelController::class, 'update'])
        ->name('notification-channels.update');
    Route::delete('configuration/notification/channels/{channel}', [NotificationChannelController::class, 'destroy'])
        ->name('notification-channels.destroy');
    Route::post('configuration/notification/channels/{channel}/test', [NotificationChannelTestController::class, 'store'])
        ->name('notification-channel-tests.store');
    Route::get('configuration/authentication', [AuthenticationConfigurationController::class, 'show'])
        ->name('configuration.authentication');
    Route::get('configuration/roles', [RoleController::class, 'index'])
        ->name('configuration.roles');
    Route::post('configuration/roles', [RoleController::class, 'store'])
        ->name('roles.store');
    Route::put('configuration/roles/{role}', [RoleController::class, 'update'])
        ->name('roles.update');
    Route::delete('configuration/roles/{role}', [RoleController::class, 'destroy'])
        ->name('roles.destroy');
    Route::get('configuration/organizations', [OrganizationController::class, 'index'])
        ->name('configuration.organizations');
    Route::post('configuration/organizations', [OrganizationController::class, 'store'])
        ->name('organizations.store');
    Route::put('configuration/organizations/{organization}', [OrganizationController::class, 'update'])
        ->name('organizations.update');
    Route::delete('configuration/organizations/{organization}', [OrganizationController::class, 'destroy'])
        ->name('organizations.destroy');
    Route::post('configuration/organizations/{organization}/merge', [OrganizationMergeController::class, 'store'])
        ->name('organization-merges.store');
    Route::post('configuration/organizations/servers/{server}/visit', [CrossOrganizationServerVisitController::class, 'store'])
        ->name('cross-organization-server-visits.store');

    // Agents
    Route::get('agents', [AgentController::class, 'index'])
        ->name('agents.index');

    // API Tokens
    Route::get('tokens', [ApiTokenController::class, 'index'])
        ->name('api-tokens.index');
    Route::post('tokens', [ApiTokenController::class, 'store'])
        ->name('api-tokens.store');
    Route::delete('tokens/{token}', [ApiTokenController::class, 'destroy'])
        ->name('api-tokens.destroy');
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
    Route::get('database-servers/create', [DatabaseServerController::class, 'create'])
        ->name('database-servers.create');
    Route::post('database-servers', [DatabaseServerController::class, 'store'])
        ->middleware('demo.readonly')
        ->name('database-servers.store');
    Route::get('database-servers/{server}', [DatabaseServerController::class, 'show'])
        ->name('database-servers.show');
    Route::get('database-servers/{server}/edit', [DatabaseServerController::class, 'edit'])
        ->name('database-servers.edit');
    Route::put('database-servers/{server}', [DatabaseServerController::class, 'update'])
        ->middleware('demo.readonly')
        ->name('database-servers.update');
    Route::delete('database-servers/{server}', [DatabaseServerController::class, 'destroy'])
        ->name('database-servers.destroy');
    Route::post('database-servers/{server}/backups', [DatabaseServerBackupController::class, 'store'])
        ->name('database-servers.backups.store');
    Route::get('database-servers/{server}/backup-databases', [DatabaseServerBackupDatabaseController::class, 'index'])
        ->name('database-servers.backup-databases.index');
    Route::put('database-servers/{server}/backup-status', [DatabaseServerBackupStatusController::class, 'update'])
        ->name('database-servers.backup-status.update');
    Route::get('database-servers/{server}/connection-status', [DatabaseServerConnectionStatusController::class, 'show'])
        ->name('database-servers.connection-status.show');
    Route::post('database-servers/{server}/adminer-session', [DatabaseServerAdminerSessionController::class, 'store'])
        ->name('database-servers.adminer-session.store');
    Route::post('database-server-connection-tests', [DatabaseServerConnectionTestController::class, 'store'])
        ->name('database-server-connection-tests.store');
    Route::post('database-discoveries', [DatabaseDiscoveryController::class, 'store'])
        ->name('database-discoveries.store');
    Route::post('ssh-connection-tests', [SshConnectionTestController::class, 'store'])
        ->name('ssh-connection-tests.store');
    Route::post('ssh-keys', [SshKeyController::class, 'store'])
        ->name('ssh-keys.store');
    Route::post('dump-command-previews', [DumpCommandPreviewController::class, 'store'])
        ->name('dump-command-previews.store');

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
    Route::get('agents/create', [AgentController::class, 'create'])
        ->name('agents.create');
    Route::post('agents', [AgentController::class, 'store'])
        ->name('agents.store');
    Route::get('agents/{agent}/edit', [AgentController::class, 'edit'])
        ->name('agents.edit');
    Route::put('agents/{agent}', [AgentController::class, 'update'])
        ->name('agents.update');
    Route::delete('agents/{agent}', [AgentController::class, 'destroy'])
        ->name('agents.destroy');
    Route::post('agents/{agent}/token', [AgentTokenController::class, 'store'])
        ->name('agent-tokens.store');

    // User management
    Route::get('users/create', [UserController::class, 'create'])
        ->name('users.create');
    Route::post('users', [UserController::class, 'store'])
        ->name('users.store');
    Route::get('users/{user}/edit', [UserController::class, 'edit'])
        ->name('users.edit');
    Route::put('users/{user}', [UserController::class, 'update'])
        ->name('users.update');
    Route::delete('users/{user}', [UserController::class, 'destroy'])
        ->name('users.destroy');
    Route::get('users/{user}/invitation-link', [UserInvitationLinkController::class, 'show'])
        ->name('user-invitation-links.show');
    Route::post('user-memberships', [UserMembershipController::class, 'store'])
        ->name('user-memberships.store');
    Route::delete('users/{user}/membership', [UserMembershipController::class, 'destroy'])
        ->name('user-memberships.destroy');
});

// Settings - all authenticated users
Route::middleware(['auth'])->group(function () {
    Route::redirect('settings', 'settings/profile');

    Route::get('settings/profile', [ProfileController::class, 'edit'])
        ->name('profile.edit');
    Route::delete('settings/profile', [ProfileController::class, 'destroy'])
        ->name('profile.destroy');
    Route::get('settings/password', [PasswordController::class, 'edit'])
        ->name('user-password.edit');
    Route::get('settings/preferences', [PreferencesController::class, 'edit'])
        ->name('preferences.edit');
    Route::put('settings/preferences', [PreferencesController::class, 'update'])
        ->name('preferences.update');

    Route::get('settings/two-factor', [TwoFactorController::class, 'show'])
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
