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
| `tests/Feature/DatabaseServer/ConnectionStatusTest.php` | 4 |  |  |
| `tests/Feature/DatabaseServer/CreateTest.php` | 28 | 7 | `tests/Feature/Web/DatabaseServer/DatabaseServerControllerTest.php` (create describe), `DatabaseServerConnectionTestControllerTest.php`, `DumpCommandPreviewControllerTest.php`; `tests/js/components/database-server/*.test.tsx`, `tests/js/pages/database-server/form.test.tsx`, `tests/js/lib/backup-summary.test.ts` |
| `tests/Feature/DatabaseServer/EditTest.php` | 18 | 7 | `tests/Feature/Web/DatabaseServer/DatabaseServerControllerTest.php` (edit describe), `DatabaseDiscoveryControllerTest.php`; `tests/js/components/database-server/backups-section.test.tsx`, `notifications-section.test.tsx`, `tests/js/pages/database-server/form.test.tsx` |
| `tests/Feature/DatabaseServer/IndexTest.php` | 14 |  |  |
| `tests/Feature/DatabaseServer/ShowTest.php` | 8 |  |  |
| `tests/Feature/DatabaseServer/SshTunnelTest.php` | 22 | 7 | `tests/Feature/Web/DatabaseServer/DatabaseServerControllerTest.php` (SSH cases of create and edit), `SshConnectionTestControllerTest.php`, `SshKeyControllerTest.php`; `tests/js/components/database-server/ssh-tunnel-section.test.tsx`. The two model tests (`requiresSshTunnel`, SSH config accessors) moved to `tests/Feature/Models/DatabaseServerTest.php` |
| `tests/Feature/DemoModeTest.php` | 21 | 1, 2, 4, 7 (partly) | Volume tests (4) to `tests/Feature/Web/Volume/VolumeControllerTest.php` (demo describe blocks); settings tests (4) to the demo blocks of `tests/Feature/Web/Settings/*ControllerTest.php`, which also cover the Fortify endpoints now blocked for the demo user; Volume tests (4) to `tests/Feature/Web/Volume/VolumeControllerTest.php` (demo describe blocks); "demo user deleting snapshots from the ui" rewritten in place over HTTP (`snapshots.destroy`, `snapshot-deletions.store`), also in `SnapshotControllerTest` / `SnapshotDeletionControllerTest`; the database server create and edit cases (2, phase 7) to the demo tests of `tests/Feature/Web/DatabaseServer/DatabaseServerControllerTest.php` |
| `tests/Feature/Livewire/ChangelogTest.php` | 3 | 0 | `tests/Feature/Web/Changelog/ChangelogControllerTest.php`, `tests/js/pages/changelog/index.test.tsx` |
| `tests/Feature/Livewire/DatabaseServer/AdminerModalTest.php` | 1 |  |  |
| `tests/Feature/Livewire/DatabaseServer/BackupDatabasesModalTest.php` | 7 |  |  |
| `tests/Feature/Livewire/DatabaseServer/IndexTest.php` | 12 |  |  |
| `tests/Feature/Livewire/FiltersAndPaginatesTest.php` | 3 | 3 (partly), 4 (partly) | The agents and users dataset rows dropped (see below); the non-filter-state test now uses the database servers index; Restores, scheduled restores and snapshots rows removed: their filters are query parameters validated by the `List…Request` (edge tests below) and `useIndexFilters` drops `page` on a filter change; "clear resets every filter" now runs on `DatabaseServer\Index` |
| `tests/Feature/Livewire/Restore/IndexTest.php` | 21 | 4 | `tests/Feature/Web/Restore/RestoreControllerTest.php`, `tests/Feature/Web/BackupJob/BackupJobControllerTest.php`, `BackupJobCancellationControllerTest.php`; `tests/js/pages/restore/index.test.tsx` |
| `tests/Feature/Livewire/Restore/ModalTest.php` | 28 | 4 (partly) | Kept until phase 7: the Livewire `Restore\Modal` still serves the database server pages. Its cases are ported for the React wizard to `tests/Feature/Web/Restore/RestorableSnapshotControllerTest.php`, `RestoreTargetControllerTest.php`, `RestoreOwnershipStatementControllerTest.php`, `RestoreControllerTest.php` (store); `tests/js/components/restore-wizard.test.tsx` |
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
| `CreateTest` / `EditTest` "can add and remove SQLite database paths", "cannot remove the last remaining backup card", "local volume options reflect use_agent state", "toggling use_agent clears local volume but keeps remote volume" | Card and path state is client-side: `tests/js/components/database-server/backups-section.test.tsx`, `agent-section.test.tsx` |
| `CreateTest` "backup summary is incomplete until volume and schedule are set…", "retention summary text adapts to each retention policy", "backup summary reports incomplete when retention settings are blank" | The live summary is computed in React: `tests/js/lib/backup-summary.test.ts` and `backups-section.test.tsx` |
| `CreateTest` "a failed save points the user at the first invalid field" (`dump_config_open`, `validation-failed` dispatch) | `surfaceValidationErrors` opens the collapsed section: `tests/js/pages/database-server/form.test.tsx`; the `SafeDumpFlags` error itself is a rule test |
| `EditTest` "loadDatabases calls form method for non-SQLite servers", "loadDatabases skips for SQLite servers", "pattern mode filters available databases and auto-loads on switch" | `DatabaseDiscoveryControllerTest` (listing, types not asked) and `backups-section.test.tsx` (pattern preview, list loaded on open in `form.test.tsx`) |
| `EditTest` "refreshVolumes can be called without error" | A partial reload of the `volumes` prop: `backups-section.test.tsx` |
| `SshTunnelTest` "SSH section is shown for SQLite with SFTP label", "a validation error on a hidden SSH field expands the SSH editor" (`showForm: true`) | Rendering: `connection-section.test.tsx`, `ssh-tunnel-section.test.tsx` "shows the SSH fields of a saved configuration when one of them is invalid" |
| `SshTunnelTest` "generateSshKey is a no-op when auth type is password", "generateSshKey replaces any existing key in the form" | The Generate button only exists for key authentication, and the endpoint never reads the form's key; the replaced key is in `ssh-tunnel-section.test.tsx` |
| `SshTunnelTest` "testSshConnection calls form method" (`testingSshConnection` state) | Loading state is client-side; the endpoint is in `SshConnectionTestControllerTest` |
| `BackupFormTest` (1, not Livewire) | `DatabaseServerControllerTest` "a backup configuration is checked…" (pattern dataset row) |
| `ConnectionRulesTest` (1, not Livewire) | Moved with the rules to `tests/Feature/Support/ConnectionRulesTest.php`, which now checks the React `CONNECTIONS` map instead of a Blade partial |
| Restore `IndexTest` "another organization restore record cannot be re-run" | Re-run data travels in the row props, so a foreign restore never reaches the page (`RestoreControllerTest` "another organization's restores are not listed"); `restores.store` 404s on foreign ids |
| ScheduledRestore `IndexTest` "an unrecognized sort column falls back to the default" | Index requests reject an unknown sort column (`ListsRecords`), tested as "an unknown sort column is rejected" |
| ScheduledRestore `IndexTest` "runNow on a disabled scheduled restore asks for confirmation", `runDisabledNow` | The confirmation is client-side (`tests/js/pages/scheduled-restore/index.test.tsx`); the endpoint runs a disabled one, tested in `ScheduledRestoreRunControllerTest` |
| Snapshot `IndexTest` "changing a filter clears the selection", "clear resets all filters" | Client state: the selection is keyed by the applied filters in `pages/snapshot/index.tsx`, and clearing is `useIndexFilters` |
| Snapshot and Restore `IndexTest` "mount opens logs modal when valid job ID is in URL" (`assertSet('showLogsModal')`) | Now the `linkedJob` prop (edge tests) and the modal opening on it (`tests/js/pages/snapshot/index.test.tsx`) |
| ScheduledRestore `ModalTest` per-step `nextStep` validation | The form validates once on save and returns to the step of the first error (React test "edits one, going back to the step the server rejects") |

## Re-ports after merging `main`

| Commit on `main` | Ported to |
|---|---|
