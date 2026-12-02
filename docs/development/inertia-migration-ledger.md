# Inertia migration ledger

Parity record for `docs/development/inertia-migration.md` (section 5.4). Deleted
in the last phase.

## Livewire test files

One row per test file that used the Livewire harness on `main` at `02bce013`,
with its test count there. "Went to" names the edge test (PHP) and the React
test (Vitest) that now own those tests, or says why they were dropped.

| File | Tests | Phase | Went to |
|---|---|---|---|
| `tests/Feature/Agent/AgentCrudTest.php` | 10 |  |  |
| `tests/Feature/Agent/AgentVersionTest.php` | 5 |  |  |
| `tests/Feature/ApiToken/IndexTest.php` | 11 |  |  |
| `tests/Feature/Auth/AcceptInvitationTest.php` | 8 |  |  |
| `tests/Feature/Configuration/ApplicationTest.php` | 5 |  |  |
| `tests/Feature/Configuration/AuthenticationTest.php` | 2 |  |  |
| `tests/Feature/Configuration/BackupTest.php` | 23 |  |  |
| `tests/Feature/Configuration/CrossOrganizationServersModalTest.php` | 6 |  |  |
| `tests/Feature/Configuration/NotificationTest.php` | 12 |  |  |
| `tests/Feature/Configuration/OrganizationTest.php` | 15 |  |  |
| `tests/Feature/Dashboard/JobStatusGridTest.php` | 5 |  |  |
| `tests/Feature/Dashboard/JobsActivityChartTest.php` | 2 |  |  |
| `tests/Feature/Dashboard/LatestJobsTest.php` | 4 |  |  |
| `tests/Feature/Dashboard/SnapshotsCardTest.php` | 3 |  |  |
| `tests/Feature/Dashboard/StorageCardTest.php` | 2 |  |  |
| `tests/Feature/Dashboard/StorageDistributionChartTest.php` | 4 |  |  |
| `tests/Feature/Dashboard/SuccessRateCardTest.php` | 3 |  |  |
| `tests/Feature/DatabaseServer/ConnectionStatusTest.php` | 4 |  |  |
| `tests/Feature/DatabaseServer/CreateTest.php` | 28 |  |  |
| `tests/Feature/DatabaseServer/EditTest.php` | 18 |  |  |
| `tests/Feature/DatabaseServer/IndexTest.php` | 14 |  |  |
| `tests/Feature/DatabaseServer/ShowTest.php` | 8 |  |  |
| `tests/Feature/DatabaseServer/SshTunnelTest.php` | 22 |  |  |
| `tests/Feature/DemoModeTest.php` | 21 | 1 (partly) | Volume tests (4) to `tests/Feature/Web/Volume/VolumeControllerTest.php` (demo describe blocks) |
| `tests/Feature/Livewire/ChangelogTest.php` | 3 | 0 | `tests/Feature/Web/Changelog/ChangelogControllerTest.php`, `tests/js/pages/changelog/index.test.tsx` |
| `tests/Feature/Livewire/DatabaseServer/AdminerModalTest.php` | 1 |  |  |
| `tests/Feature/Livewire/DatabaseServer/BackupDatabasesModalTest.php` | 7 |  |  |
| `tests/Feature/Livewire/DatabaseServer/IndexTest.php` | 12 |  |  |
| `tests/Feature/Livewire/FiltersAndPaginatesTest.php` | 3 |  |  |
| `tests/Feature/Livewire/Restore/IndexTest.php` | 21 |  |  |
| `tests/Feature/Livewire/Restore/ModalTest.php` | 28 |  |  |
| `tests/Feature/Livewire/ScheduledRestore/IndexTest.php` | 12 |  |  |
| `tests/Feature/Livewire/ScheduledRestore/ModalTest.php` | 5 |  |  |
| `tests/Feature/Livewire/Snapshot/IndexTest.php` | 40 |  |  |
| `tests/Feature/Livewire/VersionStatusTest.php` | 12 | 0 (partly) | Logic moved to `App\Services\VersionInfo` (still covered here through the Blade footer until phase 8); React side in `tests/js/components/version-status.test.tsx`, shared prop in `tests/Feature/Web/SharedPropsTest.php` |
| `tests/Feature/LocaleTest.php` | 8 |  |  |
| `tests/Feature/OrganizationSwitcherTest.php` | 3 | 0 | `tests/Feature/Web/Organization/CurrentOrganizationControllerTest.php`, `tests/js/layouts/app-layout.test.tsx` |
| `tests/Feature/Roles/RoleManagementTest.php` | 7 |  |  |
| `tests/Feature/Roles/UserAbilitiesTest.php` | 4 |  |  |
| `tests/Feature/Security/ToastMethodExposureTest.php` | 1 |  |  |
| `tests/Feature/Settings/PasswordUpdateTest.php` | 3 |  |  |
| `tests/Feature/Settings/ProfileUpdateTest.php` | 7 |  |  |
| `tests/Feature/Settings/TwoFactorAuthenticationTest.php` | 10 |  |  |
| `tests/Feature/Snapshot/CrossOrganizationTest.php` | 10 |  |  |
| `tests/Feature/User/CreateTest.php` | 8 |  |  |
| `tests/Feature/User/EditTest.php` | 11 |  |  |
| `tests/Feature/User/IndexTest.php` | 12 |  |  |
| `tests/Feature/Volume/VolumeTest.php` | 19 | 1 | `tests/Feature/Web/Volume/VolumeControllerTest.php`, `VolumeConnectionTestControllerTest.php`; `tests/js/pages/volume/index.test.tsx`, `form.test.tsx` |

## Dropped tests

| Test | Reason |
|---|---|
| `VolumeTest` "can edit volume without snapshots" (asserted `form.name`/`form.type` set) | Covered by the edit props assertions in `VolumeControllerTest` "the form starts from the volume" |
| `VolumeTest` "can delete volume" `assertSet('deleteId', …)` steps | Modal state is client-side now; the dialog is covered in `tests/js/pages/volume/index.test.tsx` |

## Re-ports after merging `main`

| Commit on `main` | Ported to |
|---|---|
