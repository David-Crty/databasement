# Inertia migration ledger

Parity record for `docs/development/inertia-migration.md` (section 5.4). Deleted
in the last phase.

## Livewire test files

One row per test file that used the Livewire harness on `main` at `02bce013`,
with its test count there. "Went to" names the edge test (PHP) and the React
test (Vitest) that now own those tests, or says why they were dropped.

| File | Tests | Phase | Went to |
|---|---|---|---|
| `tests/Feature/Agent/AgentCrudTest.php` | 10 | 3 | `tests/Feature/Web/Agent/AgentControllerTest.php`, `AgentTokenControllerTest.php` (install snippets now test `App\Support\AgentInstallCommands`); `tests/js/pages/agent/index.test.tsx`, `form.test.tsx` |
| `tests/Feature/Agent/AgentVersionTest.php` | 5 | 3 (partly) | "the agents page shows each agent version" to `AgentControllerTest` (index props) and `tests/js/pages/agent/index.test.tsx`; the model and `AgentsMenuItem` tests stay until phase 8 |
| `tests/Feature/ApiToken/IndexTest.php` | 11 | 3 | `tests/Feature/Web/ApiToken/ApiTokenControllerTest.php`, `tests/js/pages/api-token/index.test.tsx` |
| `tests/Feature/Auth/AcceptInvitationTest.php` | 8 | 2 | `tests/Feature/Web/Auth/InvitationControllerTest.php`; `tests/js/pages/auth/accept-invitation.test.tsx` |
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
| `tests/Feature/DatabaseServer/ConnectionStatusTest.php` | 4 | 7 | `tests/Feature/Web/DatabaseServer/DatabaseServerConnectionStatusControllerTest.php` (the list's per-row JSON), `DatabaseServerControllerTest.php` (show: deferred `connection`); `tests/js/pages/database-server/index.test.tsx`, `show.test.tsx` |
| `tests/Feature/DatabaseServer/CreateTest.php` | 28 |  |  |
| `tests/Feature/DatabaseServer/EditTest.php` | 18 |  |  |
| `tests/Feature/DatabaseServer/IndexTest.php` | 14 | 7 | `tests/Feature/Web/DatabaseServer/DatabaseServerControllerTest.php` (index, destroy), `DatabaseServerBackupControllerTest.php` (backup now and its toasts), `DatabaseServerBackupStatusControllerTest.php`; `tests/js/pages/database-server/index.test.tsx` |
| `tests/Feature/DatabaseServer/ShowTest.php` | 8 | 7 | `tests/Feature/Web/DatabaseServer/DatabaseServerControllerTest.php` (show, destroy); `tests/js/pages/database-server/show.test.tsx` |
| `tests/Feature/DatabaseServer/SshTunnelTest.php` | 22 |  |  |
| `tests/Feature/DemoModeTest.php` | 21 | 1, 2, 4, 7 (partly) | Volume tests (4) to `tests/Feature/Web/Volume/VolumeControllerTest.php` (demo describe blocks); settings tests (4) to the demo blocks of `tests/Feature/Web/Settings/*ControllerTest.php`, which also cover the Fortify endpoints now blocked for the demo user; Volume tests (4) to `tests/Feature/Web/Volume/VolumeControllerTest.php` (demo describe blocks); "demo user deleting snapshots from the ui" rewritten in place over HTTP (`snapshots.destroy`, `snapshot-deletions.store`), also in `SnapshotControllerTest` / `SnapshotDeletionControllerTest`; "demo user cannot delete database server" and "demo user can view database servers" rewritten in place over HTTP (`database-servers.destroy`, `database-servers.index`), the demo backup and Adminer bypasses also in `DatabaseServerBackupControllerTest` / `DatabaseServerAdminerSessionControllerTest` |
| `tests/Feature/Livewire/ChangelogTest.php` | 3 | 0 | `tests/Feature/Web/Changelog/ChangelogControllerTest.php`, `tests/js/pages/changelog/index.test.tsx` |
| `tests/Feature/Livewire/DatabaseServer/AdminerModalTest.php` | 1 | 7 | `tests/Feature/Web/DatabaseServer/DatabaseServerAdminerSessionControllerTest.php`; `tests/js/pages/database-server/index.test.tsx` "frames Adminer once it points at the server" |
| `tests/Feature/Livewire/DatabaseServer/BackupDatabasesModalTest.php` | 7 | 7 | `tests/Feature/Web/DatabaseServer/DatabaseServerBackupDatabaseControllerTest.php` (the listing), `DatabaseServerBackupControllerTest.php` (the backup of picked databases); `tests/js/pages/database-server/index.test.tsx` |
| `tests/Feature/Livewire/DatabaseServer/IndexTest.php` | 12 | 7 | `tests/Feature/Web/DatabaseServer/DatabaseServerBackupControllerTest.php` (run-backups pair), `DatabaseServerControllerTest.php` (manage-database-servers delete pair, `can` per row), `DatabaseServerBackupStatusControllerTest.php`, `DatabaseServerAdminerSessionControllerTest.php` (use-adminer pair, global switch, unsupported types, SSH); `tests/js/pages/database-server/index.test.tsx` |
| `tests/Feature/Livewire/FiltersAndPaginatesTest.php` | 3 | 3, 4, 7 | Deleted with `FiltersAndPaginates` in phase 7. The agents and users dataset rows dropped (see below); restores, scheduled restores, snapshots and database servers: their filters are query parameters validated by the `List…Request` (edge tests) and `useIndexFilters` drops `page` on a filter change and clears every filter; the non-filter-state and clear tests dropped (see below) |
| `tests/Feature/Livewire/Restore/IndexTest.php` | 21 | 4 | `tests/Feature/Web/Restore/RestoreControllerTest.php`, `tests/Feature/Web/BackupJob/BackupJobControllerTest.php`, `BackupJobCancellationControllerTest.php`; `tests/js/pages/restore/index.test.tsx` |
| `tests/Feature/Livewire/Restore/ModalTest.php` | 28 | 4, 7 | Deleted in phase 7 with the Livewire `Restore\Modal`, once the database server pages opened the React wizard. Its cases were ported in phase 4 for the React wizard to `tests/Feature/Web/Restore/RestorableSnapshotControllerTest.php`, `RestoreTargetControllerTest.php`, `RestoreOwnershipStatementControllerTest.php`, `RestoreControllerTest.php` (store); `tests/js/components/restore-wizard.test.tsx` |
| `tests/Feature/Livewire/ScheduledRestore/IndexTest.php` | 12 | 4 | `tests/Feature/Web/ScheduledRestore/ScheduledRestoreControllerTest.php`, `ScheduledRestoreRunControllerTest.php`; `tests/js/pages/scheduled-restore/index.test.tsx` |
| `tests/Feature/Livewire/ScheduledRestore/ModalTest.php` | 5 | 4 | `ScheduledRestoreControllerTest.php` (store, update), `tests/Feature/Web/Restore/RestoreTargetControllerTest.php` (existing databases); `tests/js/pages/scheduled-restore/index.test.tsx` (steps, autocomplete) |
| `tests/Feature/Livewire/Snapshot/IndexTest.php` | 40 | 4 | `tests/Feature/Web/Snapshot/SnapshotControllerTest.php`, `SnapshotCommentControllerTest.php`, `SnapshotLockControllerTest.php`, `SnapshotDeletionControllerTest.php`, `tests/Feature/Web/BackupJob/*`; `tests/js/pages/snapshot/index.test.tsx`, `tests/js/components/job-logs-modal.test.tsx` |
| `tests/Feature/Livewire/VersionStatusTest.php` | 12 | 0 (partly) | Logic moved to `App\Services\VersionInfo` (still covered here through the Blade footer until phase 8); React side in `tests/js/components/version-status.test.tsx`, shared prop in `tests/Feature/Web/SharedPropsTest.php` |
| `tests/Feature/LocaleTest.php` | 8 | 2 | Middleware tests (4) to `tests/Feature/Middleware/SetLocaleTest.php`; the page and the switch to `tests/Feature/Web/Settings/PreferencesControllerTest.php`, `tests/js/pages/settings/preferences.test.tsx` |
| `tests/Feature/OrganizationSwitcherTest.php` | 3 | 0 | `tests/Feature/Web/Organization/CurrentOrganizationControllerTest.php`, `tests/js/layouts/app-layout.test.tsx` |
| `tests/Feature/Roles/RoleManagementTest.php` | 7 | 3 (partly) | "editing a user preserves their custom role" to `tests/Feature/Web/User/UserControllerTest.php`; the Roles screen tests stay for phase 6 |
| `tests/Feature/Roles/UserAbilitiesTest.php` | 4 | 3 | `tests/Feature/Web/User/UserControllerTest.php` (edit describe: preload, grant, self-grant), `tests/js/pages/user/form.test.tsx` |
| `tests/Feature/Security/ToastMethodExposureTest.php` | 1 | 2 (re-targeted) | Still Livewire: drives `VersionStatus` now that `AcceptInvitation` is gone; goes with `App\Traits\Toast` in the last phase |
| `tests/Feature/Settings/PasswordUpdateTest.php` | 3 | 2 | `tests/Feature/Web/Settings/PasswordControllerTest.php`; `tests/js/pages/settings/password.test.tsx` |
| `tests/Feature/Settings/ProfileUpdateTest.php` | 7 | 2 | `tests/Feature/Web/Settings/ProfileControllerTest.php`; `tests/js/pages/settings/profile.test.tsx` |
| `tests/Feature/Settings/TwoFactorAuthenticationTest.php` | 10 | 2 | `tests/Feature/Web/Settings/TwoFactorControllerTest.php`; `tests/js/pages/settings/two-factor.test.tsx` |
| `tests/Feature/Snapshot/CrossOrganizationTest.php` | 10 | 4 | The Livewire case ("cannot be deleted from the snapshot list") rewritten in place over HTTP; the rest never used Livewire |
| `tests/Feature/User/CreateTest.php` | 8 | 3 | `tests/Feature/Web/User/UserControllerTest.php`, `UserMembershipControllerTest.php`, `tests/Feature/Actions/User/CreateUserActionTest.php`, `AssignUserToOrganizationActionTest.php`; `tests/js/pages/user/form.test.tsx` |
| `tests/Feature/User/EditTest.php` | 11 | 3 | `tests/Feature/Web/User/UserControllerTest.php`, `tests/Feature/Actions/User/UpdateUserActionTest.php`; `tests/js/pages/user/form.test.tsx` |
| `tests/Feature/User/IndexTest.php` | 12 | 3 | `tests/Feature/Web/User/UserControllerTest.php`, `UserMembershipControllerTest.php`, `UserInvitationLinkControllerTest.php`; `tests/js/pages/user/index.test.tsx` |
| `tests/Feature/Volume/VolumeTest.php` | 19 | 1 | `tests/Feature/Web/Volume/VolumeControllerTest.php`, `VolumeConnectionTestControllerTest.php`; `tests/js/pages/volume/index.test.tsx`, `form.test.tsx` |

## Dropped tests

| Test | Reason |
|---|---|
| `VolumeTest` "can edit volume without snapshots" (asserted `form.name`/`form.type` set) | Covered by the edit props assertions in `VolumeControllerTest` "the form starts from the volume" |
| `VolumeTest` "can delete volume" `assertSet('deleteId', …)` steps | Modal state is client-side now; the dialog is covered in `tests/js/pages/volume/index.test.tsx` |
| `AgentCrudTest`, `User/IndexTest` `assertSet('showDeleteModal'/'showRemoveModal'/'showCopyModal'/'showTokenModal', …)`, `assertSet('deleteServerCount', 1)`, `closeTokenModal` steps | Modal state is client-side now; the dialogs (server count warning, blocked reasons, token and invitation modals) are covered in `tests/js/pages/agent/*` and `tests/js/pages/user/*`, the counts and reasons as row props in the edge tests |
| `ApiToken/IndexTest` "regular user cannot revoke another users token" (silent no-op with an error toast) | Now a 403 from `DeleteApiTokenRequest` (policy `PersonalAccessTokenPolicy`), asserted in `ApiTokenControllerTest` |
| `FiltersAndPaginatesTest` dataset rows `agents` and `users` | `useIndexFilters` returns to page 1 on any filter change by construction (the visit drops `page`), covered once in `tests/js/pages/volume/index.test.tsx` |
| `DemoModeTest` "demo user can access api tokens settings" | Kept as is: a plain GET, still valid against the Inertia page |
| `TwoFactorAuthenticationTest` "setup data error is shown when the stored secret cannot be decrypted" (PHP side) | The setup data now comes from Fortify's QR and secret-key endpoints, which are Fortify's to test; the alert on a failed fetch is in `tests/js/pages/settings/two-factor.test.tsx` "reports setup data it could not fetch" |
| `TwoFactorAuthenticationTest` `assertSet('showModal' / 'showVerificationStep' / 'qrCodeSvg')`, `resetVerification` steps | Modal state is client-side; the steps (QR, verify, back, close) are in `tests/js/pages/settings/two-factor.test.tsx`. The Fortify calls behind them are in `TwoFactorControllerTest` "Fortify endpoints behind the page" |
| `ProfileUpdateTest` "oauth user sees disabled email field" (`assertSee`) | Rendering: `tests/js/pages/settings/profile.test.tsx` "locks the email of an OAuth user" |
| `LocaleTest` "setting invalid locale is ignored" | An unknown locale is now a validation error rather than a silent no-op: `PreferencesControllerTest` "an unknown language is rejected" |
| `LocaleTest` "french translations are applied when locale is fr" (`assertSee('Apparence')`) | The page text is translated in React from `app.locale`: `PreferencesControllerTest` "the page is in the language of the locale cookie" asserts the prop |
| `RegistrationTest` "registration screen renders validation errors inline for each field" (asserted Blade HTML and old input) | Errors per field: `RegistrationTest` "registration validation errors come back per field" and `tests/js/pages/auth/register.test.tsx`; old input no longer exists (the form keeps its state client-side) |
| `AuthenticationTest`, `RegistrationTest`, `PasswordResetTest`, `PasswordConfirmationTest`, `TwoFactorChallengeTest` "screen can be rendered" / OAuth button `assertSeeText` / OAuth-only `assertDontSee` tests | Not Livewire, moved: `tests/Feature/Web/Auth/FortifyViewsTest.php` asserts the component and props (and exports the fixtures), `tests/js/pages/auth/*` the rendering |
| Snapshot `IndexTest` "triggerRestore dispatches open-restore-modal", Restore `IndexTest` "openNewRestore / rerunRestore dispatch the modal", ScheduledRestore `IndexTest` "openCreate dispatches the modal open event" | No server round trip opens a modal any more; the React tests open the wizard and the form, and the endpoints they call authorize (`RestorableSnapshotControllerTest`, `ScheduledRestoreControllerTest`) |
| Restore `IndexTest` "another organization restore record cannot be re-run" | Re-run data travels in the row props, so a foreign restore never reaches the page (`RestoreControllerTest` "another organization's restores are not listed"); `restores.store` 404s on foreign ids |
| ScheduledRestore `IndexTest` "an unrecognized sort column falls back to the default" | Index requests reject an unknown sort column (`ListsRecords`), tested as "an unknown sort column is rejected" |
| ScheduledRestore `IndexTest` "runNow on a disabled scheduled restore asks for confirmation", `runDisabledNow` | The confirmation is client-side (`tests/js/pages/scheduled-restore/index.test.tsx`); the endpoint runs a disabled one, tested in `ScheduledRestoreRunControllerTest` |
| Snapshot `IndexTest` "changing a filter clears the selection", "clear resets all filters" | Client state: the selection is keyed by the applied filters in `pages/snapshot/index.tsx`, and clearing is `useIndexFilters` |
| Snapshot and Restore `IndexTest` "mount opens logs modal when valid job ID is in URL" (`assertSet('showLogsModal')`) | Now the `linkedJob` prop (edge tests) and the modal opening on it (`tests/js/pages/snapshot/index.test.tsx`) |
| ScheduledRestore `ModalTest` per-step `nextStep` validation | The form validates once on save and returns to the step of the first error (React test "edits one, going back to the step the server rejects") |
| Server `IndexTest` "can sort by column" (asserted the default `sortBy`), "displays pagination when many servers exist" | `DatabaseServerControllerTest` "the newest servers come first, ten per page" asserts the default sort and the paginator props |
| Server `IndexTest` "clear resets search and type filters", `FiltersAndPaginatesTest` "clear resets every filter and returns to the first page", "changing non-filter state leaves the current page alone" | Client state: clearing is `useIndexFilters` (covered in the snapshot and volume page tests); the server holds no state, and a deletion goes back to the URL it started from, page included (`DatabaseServerControllerTest` "manage-database-servers allows deleting a server, back to where it started") |
| Server `ShowTest` "delete cascades to scheduled restores referencing the server" | A foreign key cascade ("What NOT to test") |
| Server `ShowTest` "confirmRestore on a Redis server opens the redis info modal", Livewire server `IndexTest` "operate-restores allows starting a restore from a server" / "without operate-restores, starting a restore is forbidden" | No server round trip opens a modal: `can.restore` is a prop (`DatabaseServerControllerTest`), the wizard's endpoints authorize (`RestorableSnapshotControllerTest`, `RestoreTargetControllerTest`), and the React tests open the wizard or, for Redis, the manual steps |
| `AdminerModalTest`, `BackupDatabasesModalTest`, server `ShowTest` `assertSet('showModal' / 'showDeleteModal', …)` steps | Modal state is client-side; the dialogs are covered in `tests/js/pages/database-server/*` |
| `ConnectionStatusTest` `assertSeeHtml('bg-success' / 'bg-error')` | The status is asserted as JSON and deferred props; the dot's colour and label in the React page tests |

## Re-ports after merging `main`

| Commit on `main` | Ported to |
|---|---|
