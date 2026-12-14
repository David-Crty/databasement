<?php

use App\Actions\BackupSchedule\CreateBackupScheduleAction;
use App\Actions\BackupSchedule\UpdateBackupScheduleAction;
use App\Enums\Ability;
use App\Models\BackupSchedule;
use App\Models\DatabaseServer;
use App\Models\ScheduledRestore;
use App\Models\User;

function scheduleManager(): User
{
    return User::factory()->withAbilities([Ability::ManageBackupSettings->value])->create();
}

test('manage-backup-settings creates a schedule', function () {
    CreateBackupScheduleAction::shouldRun()->once()->with('Every 3 Hours', '0 */3 * * *');

    $this->actingAs(scheduleManager())
        ->post(route('backup-schedules.store'), ['name' => 'Every 3 Hours', 'expression' => '0 */3 * * *'])
        ->assertRedirect()
        ->assertInertiaFlash('toast.type', 'success');
});

test('without manage-backup-settings, creating a schedule is forbidden', function () {
    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageBackupSettings->value)->create())
        ->post(route('backup-schedules.store'), ['name' => 'Every 3 Hours', 'expression' => '0 */3 * * *'])
        ->assertForbidden();
});

test('a schedule needs a unique name and a valid cron expression', function () {
    $this->actingAs(scheduleManager())
        ->post(route('backup-schedules.store'), ['name' => 'Daily', 'expression' => 'not valid'])
        ->assertSessionHasErrors(['name', 'expression']);
});

test('manage-backup-settings edits a schedule, keeping its own name', function () {
    $schedule = BackupSchedule::factory()->create(['name' => 'Old Name', 'expression' => '0 1 * * *']);
    UpdateBackupScheduleAction::shouldRun()->once()->withArgs(fn (BackupSchedule $updated, string $name, string $expression) => $updated->is($schedule)
        && $name === 'Old Name'
        && $expression === '0 6 * * *');

    $this->actingAs(scheduleManager())
        ->put(route('backup-schedules.update', $schedule), ['name' => 'Old Name', 'expression' => '0 6 * * *'])
        ->assertSessionHasNoErrors()
        ->assertRedirect();
});

test('without manage-backup-settings, editing a schedule is forbidden', function () {
    $schedule = BackupSchedule::factory()->create();

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageBackupSettings->value)->create())
        ->put(route('backup-schedules.update', $schedule), ['name' => 'X', 'expression' => '0 6 * * *'])
        ->assertForbidden();
});

test('manage-backup-settings deletes an unused schedule', function () {
    $schedule = BackupSchedule::factory()->create();

    $this->actingAs(scheduleManager())
        ->delete(route('backup-schedules.destroy', $schedule))
        ->assertRedirect()
        ->assertInertiaFlash('toast.type', 'success');

    $this->assertDatabaseMissing('backup_schedules', ['id' => $schedule->id]);
});

test('without manage-backup-settings, deleting a schedule is forbidden', function () {
    $schedule = BackupSchedule::factory()->create();

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageBackupSettings->value)->create())
        ->delete(route('backup-schedules.destroy', $schedule))
        ->assertForbidden();
});

test('a schedule still in use is kept, with the reason', function (Closure $use, string $message) {
    $schedule = $use();

    $this->actingAs(scheduleManager())
        ->delete(route('backup-schedules.destroy', $schedule))
        ->assertInertiaFlash('toast.type', 'error')
        ->assertInertiaFlash('toast.message', $message);

    $this->assertDatabaseHas('backup_schedules', ['id' => $schedule->id]);
})->with([
    'by a server' => [fn () => DatabaseServer::factory()->create()->backups->first()->backupSchedule, 'Cannot delete a schedule that is in use by database servers.'],
    'by a scheduled restore' => [function () {
        $schedule = BackupSchedule::factory()->create();
        ScheduledRestore::factory()->create(['backup_schedule_id' => $schedule->id]);

        return $schedule;
    }, 'Cannot delete a schedule that is in use by scheduled restores.'],
]);
