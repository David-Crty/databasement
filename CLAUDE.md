# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Laravel application for managing database server backups. Its web UI is being migrated from Livewire + Mary UI to **Inertia 3 + React 19 + TypeScript** styled with daisyUI 5 / Tailwind 4 (see "Frontend (Inertia + React)" below and `docs/development/inertia-migration.md`): ported pages are React, the others are still Livewire with Mary UI (robsontenorio/mary). The application allows users to register database servers (MySQL, PostgreSQL, MariaDB, Microsoft SQL Server, MongoDB, SQLite, Firebird, Redis/Valkey), test connections, and manage backup configurations. See Boost's Foundational Context below for exact package versions.

## Development Commands

**IMPORTANT**: All PHP commands MUST be run through Docker. Never run `php`, `composer`, or `vendor/bin/*` commands directly on the host. Use the Makefile targets or `docker compose exec --user application -T app <command>` instead. Always include `--user application` to ensure correct file permissions. 

**In a git worktree, use the Makefile targets** (they work unchanged there, a bare `docker compose` does not). Load the `worktree-development` skill before running anything in one.

This overrides any bundled guideline or skill that shows a bare command — notably the `pestphp/pest-plugin-agent` rules at the end of this file, whose `vendor/bin/pest --agent='…'` examples must be run as `docker compose exec --user application -T app vendor/bin/pest --agent='…'`.

### Setup and Installation
```bash
make setup              # Full project setup: install deps, env setup, generate key, migrate, build assets
make install            # Install composer and npm dependencies only
docker compose exec --user application -T app composer require <package>  # Install a composer package
docker compose exec --user application -T app composer remove <package>   # Remove a composer package
```

### Running the Application
```bash
make start              # Start all Docker services: php (FrankenPHP), queue worker, mysql, postgres, redis
docker compose up -d    # Alternative: direct docker compose command
docker compose logs -f  # View logs from all services
docker compose logs -f queue  # View queue worker logs only
```

### Testing

**IMPORTANT**: ALWAYS use `make test` commands for running tests. NEVER use `docker compose exec ... php artisan test` directly - it runs tests sequentially and is much slower.

```bash
make test                           # Run all tests in parallel (fast iteration) - ALWAYS USE THIS
make test-sequential                # Run tests sequentially (for debugging only)
make test-filter FILTER=DatabaseServer  # Run specific test class/method
make test-coverage                  # Run tests with coverage report
make test-tia                       # Fast TIA replay - a hint only, never a gate (see below)
make test-tia-baseline              # (Re)record the TIA baseline
```

Tests run in parallel by default using Pest's parallel testing feature. The full suite is about 1700 tests. Use `make test-sequential` if you need to debug test order issues.

`make test` and the pre-commit hook can take a few minutes depending on the machine (around 5 minutes in CI). Give the Bash call a long timeout (up to 600000 ms) or run it in the background.

#### Test Impact Analysis (`make test-tia`)

Pest 5's TIA replays cached results and re-runs only the tests affected by the working tree, turning the ~110s suite into a ~2s replay. It is **opt-in only** — it is deliberately absent from `make test`, the pre-commit hook, and CI.

**Never treat a green `make test-tia` as proof the suite passes.** On this codebase the recorded graph carries test edges for only 177 of 291 `app/` files, and `app/Livewire` is almost entirely missing (2 of 70 files have edges). Removing an `authorize()` call from a Livewire component produced `1487 passed` under TIA while the full suite failed on it. Use it for fast inner-loop feedback, then always confirm with `make test` before committing.

Two gotchas if you touch these targets:
- `php artisan test` rejects `--tia` (Collision does not forward the option), so the TIA targets call `vendor/bin/pest` directly.
- The baseline **must** be recorded with `--coverage`. Without it, Pest's own recorder registers zero `app/` files (pcov only sees files compiled inside its start window, and Laravel compiles everything during bootstrap), so every change replays green.

#### One-off snippets (`--agent`)

`pestphp/pest-plugin-agent` runs a snippet inside the full test environment (factories, `RefreshDatabase`, HTTP/Livewire assertions) without creating a test file. Prefer this over `tinker` when you need to verify behaviour that depends on the testing config:

```bash
docker compose exec --user application -T app vendor/bin/pest \
  --agent='$user = \App\Models\User::factory()->create(); $this->actingAs($user)->get("/dashboard")->assertOk();'
```

The rest of the `pest-plugin-agent` skill applies as written.

#### Agent-Optimized Output (laravel/pao)

When you run `make test` / `make phpstan` / `make lint-check`, output is compact JSON, not verbose logs. A passing run is one line:

```json
{"tool":"pest","result":"passed","tests":18,"passed":18,"assertions":79,"duration_ms":8657}
```

A failing run adds a `failures` array with the file, line, and message for each failure — that's the detail to act on. Set `PAO_DISABLE=1` to force verbose output if you need it.

### Test Strategy
- Focus on testing business logic and behaviors
- Do not test framework internals or trust that Laravel/Livewire works correctly
- Keep tests minimal and focused - one test per behavior when possible

#### Where does a test go?

| You are testing… | Put it in… |
|---|---|
| A business rule, an edge case of an operation, what gets persisted, dispatched or notified | `tests/Feature/Actions/<Domain>/<Action>Test.php` |
| Who may call it (abilities, demo mode, organization isolation) | The edge test, as an allow/deny pair named by ability |
| How edge input becomes action arguments | The edge test, with `<Action>::shouldRun()->withArgs(...)` |
| Status codes, JSON shape, MCP text, toasts, command output | The edge test |
| That the edge is wired at all | **One** unmocked happy path per edge |

#### What NOT to Test
- **Form validation rules** - Laravel validation works, don't test `required`, `max:255`, etc.
- **Eloquent relationships** - Don't test that `hasMany`/`belongsTo` work
- **Eloquent cascades** - Don't test `onDelete('cascade')` behavior
- **Session flash messages** - Don't test that `session('status')` contains a message
- **Redirect responses** - Testing redirect URL once per flow is enough
- **Multiple variations of the same thing** - e.g., don't test weekly AND daily recurrence separately

#### What TO Test
- **Authorization** - Who can access what (guests, users, admins)
- **Business logic** - Core application behavior (backup works, restore works, cleanup deletes correct snapshots)
- **Integration points** - External services, commands, scheduled tasks
- **Edge cases in YOUR code** - Not edge cases in the framework

#### Mocking Strategy

**DO Mock:**
- External API services
- Third-party libraries (AWS SDK, S3 client, etc.)

**DON'T Mock:**
- Model/ORM methods
- Simple utility functions

### Code Quality
```bash
make lint-fix           # Auto-fix code style with Laravel Pint (recommended)
make lint-check         # Check code style without fixing

make phpstan            # Run PHPStan static analysis
make analyse            # Alias for phpstan

make ide-helper         # Regenerate model type hints for PHPStan
```

PHPStan analyses `app/` only (level 7). `pestphp/pest-plugin-phpstan` is registered in `phpstan.neon` so Pest's functional API (`it`/`test`/`expect`, closure `$this`) is understood, but it stays dormant until `tests/` is added to `paths` — which is a separate piece of work (~380 errors at level 2, 1000+ at level 7).

### Model Type Hints (IDE Helper)

PHPStan reads model property/method types from `_ide_helper_models.php` (gitignored, generated). After changing a model's casts, `$fillable`, relationships, or scopes, run `make ide-helper` so PHPStan sees the new types. Without it, PHPStan may report wrong-type or undefined-method errors. Only run `make ide-helper` (which uses `--write-mixin`); never `ide-helper:models --write`, as that pollutes the model files with inline docblocks.

### Database Operations
```bash
make migrate                # Run pending migrations
make migrate-fresh          # Drop all tables and re-migrate
make migrate-fresh-seed     # Fresh migration with seeders
make db-seed                # Run database seeders
```

### Asset Building
```bash
make build              # Build production assets with Vite (Wayfinder generation goes through the container)
make dev-assets         # Vite dev server
make wayfinder          # Regenerate the typed route helpers (resources/js/actions, routes, wayfinder; gitignored)
make fixtures           # Regenerate the React page fixtures from the web edge tests (tests/js/fixtures; gitignored)
make lint-js            # ESLint + Prettier check (make lint-js-fix to fix)
make types-js           # tsc on the app and its tests
make test-js            # Vitest with coverage
```

npm runs on the host. Use the `make` targets rather than bare `npm run build`: the Wayfinder Vite plugin shells out to `php artisan`, which only exists in the container, and the Makefile passes it the container's artisan command.

### Docker Services
```bash
make start                      # Start all services (php, queue worker, mysql, postgres, redis)
docker compose up -d            # Alternative: direct docker compose command
docker compose down             # Stop all services
docker compose down -v          # Stop and remove volumes
docker compose logs -f queue    # View queue worker logs
docker compose restart queue    # Restart queue worker (after code changes)
```

The Docker setup provides:
- **php**: FrankenPHP server on port 2226 (http://localhost:2226)
- **queue**: Queue worker processing backup/restore jobs
- **mysql**: MySQL 8.0 on port 3306 (user: admin, password: admin, db: testdb)
- **postgres**: PostgreSQL 16 on port 5432 (user: admin, password: admin, db: testdb)
- **redis**: Redis 7 on port 6379

**Queue Worker**: The queue service automatically starts with `make start` and processes jobs from the `backups` queue. It restarts automatically on failure and respects a max of 1000 jobs before auto-restarting (prevents memory leaks).

**Logging**: the image sets `LOG_CHANNEL=stdio` (`config/logging.php`): warnings and above to stderr, the rest to stdout, because a container runtime only learns a line's level from its stream. Keep that split intact: supervisord must not merge stderr into stdout, Caddy logs to stdout, and a long-running command that logs (like `agent:run`) writes through `Log::channel('stdio')` rather than `$this->line()`.

## Agent Mode

When `DATABASEMENT_URL` is set, the app runs as a remote agent — it only executes the `agent:run` CLI command (polls an API and runs `BackupTask` or `RestoreTask`). It never uses the app's own database.

Config files check `env('DATABASEMENT_URL')` to swap database-dependent drivers for in-memory/no-op alternatives:

- **Database**: `agent` connection (SQLite `:memory:`)
- **Cache**: `array` driver
- **Queue**: `sync` driver
- **Session**: `array` driver

This means agent mode requires zero database configuration.

**Agent job types** (`App\Enums\AgentJobType`) each have two halves: an app-side `AgentJobHandler` (`app/Services/Agent/Handlers/`: lease, max attempts, the job record it reports to, what ack/fail do) and an agent-side `AgentJobRunner` (`app/Services/Agent/Runners/`, registered in `AgentRunCommand::RUNNERS`). A new type needs an enum case, both halves, and a `Dispatch*Action` (`app/Actions/`) that routes to the agent or the app queue. Agents advertise their runners' types when claiming and are only handed those, so an older agent never receives a type it cannot run; agents up to 1.8 advertise nothing and get backup + discover. Keep the `payload.type` the claim response adds and the `discovered-databases` endpoint: 1.8 agents rely on both.

**Agent compatibility is guaranteed within a minor version.** Agents send their version on every request (`X-Databasement-Version` / `X-Databasement-Commit`), and the Agents page and sidebar treat an agent whose major.minor matches the server's as up to date, whatever the patch. A patch release must therefore never break an agent of the same minor, in either direction (new server with an older agent, or the reverse).

- **Breaking for agents**: removing or renaming an `/api/v1/agent/*` endpoint or a response field the agent reads, making a request field required, changing what a payload field means, or changing what the agent sends in a way the previous server rejects.
- **Not breaking** (fine in a patch): a new job type (agents advertise their runners, so older ones never receive it), a new optional request field, a new response key older agents ignore.
- A breaking change ships in a **new minor**, and its PR title uses the `agent` scope with a `!` (`feat(agent)!: …`, `fix(agent)!: …`). `make release` refuses a patch version when a commit since the last tag has that title, even when the changelog entry was written beforehand, and the `/changelog` skill checks the same.

## Architecture

### Application Structure

**Inertia pages** (ported): `App\Http\Controllers\Web\<Domain>\*Controller` render `resources/js/pages/<domain>/<method>.tsx`. Ported so far: Changelog, Volumes, Snapshots, Restores, Scheduled restores (with the shared job widgets and the restore wizard, `resources/js/components/restore/restore-wizard.tsx`), Dashboard (deferred cards from `App\Queries\DashboardQuery`, charts through `resources/js/components/chart.tsx`), the database server list and page (`DatabaseServerController@index/show/destroy`, plus noun controllers for backup now, the backup-databases modal, the Adminer session, the backup switch and the per-row connection status). See "Frontend (Inertia + React)".

**Database server form** (Inertia + React): `DatabaseServerController@create/store/edit/update` and `resources/js/components/database-server/server-form.tsx`, one `useForm` shared by a component per section (agent, connection with `connections/<type>.tsx`, SSH tunnel, dump options, backup configuration cards, notifications). The per-type knowledge stays in PHP (`App\Support\DatabaseConnection\*ConnectionRules`, also used by the REST API) and reaches the form as the `types` prop. Its live calls are JSON endpoints posting the unsaved connection (`connectionPayload()`): connection and SSH tests, database discovery, SSH key generation, dump command preview (`Web\DatabaseServer\*Controller`, requests using `Concerns\ReadsUnsavedConnection`).

**Settings and auth pages** (Inertia + React): `resources/js/pages/settings/*` (profile with account deletion, password, preferences, two-factor) and `resources/js/pages/auth/*` (login, register, password reset and confirmation, two-factor challenge, invitation), in `AuthLayout` for guests.
- Fortify renders the auth pages (`FortifyServiceProvider::configureViews()` returns `Inertia::render('auth/…')`, keeping its guards) and owns their endpoints, as well as the profile, password and two-factor endpoints the settings pages post to (`App\Actions\Fortify\UpdateUserProfileInformation`/`UpdateUserPassword`, toasts from `App\Http\Responses\*Response`). Our controllers (`App\Http\Controllers\Web\Settings\*`, `Web\Auth\InvitationController`) only render the pages, delete the account, save the locale and accept invitations.
- The 2FA setup key, QR code and recovery codes are fetched from Fortify's JSON endpoints into component state (`useJsonAction`), never sent as page props.
- `DemoModeMiddleware` blocks the demo user from the account pages **and** the endpoints behind them (`$restrictedRoutesForDemo`): add any new account-changing route there.

**Models**: Uses ULIDs for primary keys
- `DatabaseServer` - Stores connection info (password hidden in responses)
- `Backup` - Backup configuration (recurrence, volume)
- `Snapshot` - Individual backup snapshots with metadata (includes `job_id` for queue tracking)
- `Restore` - Tracks restore operations with status, timing, and error handling
- `Volume` - Storage destinations (local, S3, etc.)

**Queue Jobs**:
- `ProcessBackupJob` - Wraps `BackupTask` service for async execution
- `ProcessRestoreJob` - Wraps `RestoreTask` service for async execution

Both take their tries, timeout and backoff from the `backup.job_tries` / `backup.job_timeout` / `backup.job_backoff` app settings (Configuration → Backup; defaults 3 tries, 7200s, 60s).

**Services**:
- `BackupTask` - Executes database backups (dump, compress, transfer to volume)
- `RestoreTask` - Restores database snapshots (download, decompress, drop/create DB, restore)

### Key Patterns

1. **Livewire Architecture**: The app uses class-based Livewire components for the main pages not yet ported. Settings and authentication pages are Inertia + React (see above). All full-page Livewire components use `Route::livewire()` routing.

2. **Mary UI Components**: All UI components use Mary UI (built on daisyUI), without a prefix (`<x-button>`, `<x-input>`, `<x-card>`). See "Working with Mary UI Components" below. Dark mode follows system preference (`prefers-color-scheme`).

3. **Database Connection Testing**: `DatabaseProvider::testConnectionForServer()` orchestrates connection tests (including SSH tunnels and SFTP for remote SQLite), delegating to the appropriate `DatabaseInterface` handler. Each handler implements its own `testConnection()` method.

4. **Authentication**: Laravel Fortify handles auth with optional two-factor authentication. All main routes require `auth` and `verified` middleware.

5. **Form Validation**: Livewire components use `#[Validate]` attributes or inline validation in methods. Ported pages validate in their `App\Http\Requests\Web\*` form requests.

6. **ULID Primary Keys**: Database models use ULIDs instead of auto-incrementing integers for better distributed system support.

7. **Backup & Restore Workflow** (Async via Queue):
   - **Backup**: User clicks "Backup" → `ProcessBackupJob` dispatched to queue → Queue worker (Docker service) executes `BackupTask` service → Creates `Snapshot` record with status tracking
   - **Restore**: User submits restore → `Restore` record created → `ProcessRestoreJob` dispatched to queue → Queue worker executes `RestoreTask` service
   - **Queue Processing**: Jobs run asynchronously in the dedicated `queue` Docker service on the `backups` queue with proper error handling and status updates
   - **BackupTask**: Uses database-specific dump commands (mysqldump/pg_dump), compresses with gzip, transfers to volume storage
   - **RestoreTask**: Downloads snapshot, decompresses, validates compatibility, drops/creates target database, restores data
   - **Cross-server restore**: Snapshots can be restored from one server to another (e.g., prod → staging) as long as database types match
   - **Same-server restore**: Can restore old snapshots back to the same server (e.g., rollback)
   - Both services handle MySQL, MariaDB, and PostgreSQL with appropriate SSL/connection handling

### Actions

An operation that more than one edge performs (Livewire, REST API, MCP, console/scheduler, agent API, queue jobs) lives in one action class, `App\Actions\<Domain>\<Verb><Subject>Action`.

**When to use one:** a business operation, meaning it changes state, enforces a domain rule (and throws when it is broken), and has one outcome you can name with a verb. Rule of thumb: an action decides and records; an engine does the work.

**When not to:**
- Engines and drivers that do the work given a complete config (`BackupTask`, `RestoreTask`, `Databases/*`, `Filesystems/*`, `Compressors/*`, `ShellProcessor`, `SshTunnelService`). They touch no models and also run inside the agent, which has no database.
- Builders, agent protocol code and infrastructure (`BackupJobFactory`, `AgentJobPayloadBuilder`, `Services/Agent/*`, `NotificationService`, `CurrentOrganization`).
- Reads (`app/Queries`, model scopes) and input validation.
- A mutation only one edge performs: keep it in that edge until a second edge needs it.
- A thin wrapper around a single service call that is already shared.

**Rules** (`tests/Unit/ArchitectureTest.php` enforces the shape):
- Only `use AsFake, AsObject;` from `lorisleiva/laravel-actions` (never `AsAction`/`AsController`/`AsJob`/`AsCommand`/`AsListener`), not `final`, one public `handle()`. Call it everywhere as `X::run(...)`, never injected or resolved with `app()`.
- Verbs: `Create`, `Update`, `Delete`, `Sync`, `Assign`, `Trigger`, `Dispatch`, `Run`, `Record`, `Complete`, `Fail`, `Finish`, `Apply`, `Verify`, `Merge`. No vague verbs (`Handle`, `Process`, `Save`, `Get`, `Check`) and no edge words (`Api`, `Livewire`, `Mcp`, `Job`, …).
- Edges validate input, authorize, resolve the current organization and user, and translate the result (toasts, HTTP status, MCP text). Actions take an `Organization` and a `?int $triggeredByUserId` explicitly and return models, scalars or `readonly *Result` DTOs, never UI strings. They throw a `ValidationException` for input the user can fix, or a domain exception in `App\Exceptions\<Domain>\` for a state conflict.
- Wrap multi-row writes in `DB::transaction()`, keep storage deletions outside it, and defer new side effects with `DB::afterCommit()`.
- Never rename or move an `App\Jobs\*` class: queued payloads reference it. A job's `handle()` just calls the action.
- Action tests in `tests/Feature/Actions/<Domain>/` own the business rules; entry-point tests cover only their edge's contract (see "Where does a test go?").
- Refactoring agent-side code into actions must keep every `/api/v1/agent/*` request and response identical (see "Agent compatibility" above).

### Routing

Routes are defined in `routes/web.php`:
- Public: `/` (welcome page)
- Authenticated: `/dashboard`, `/database-servers/*`, `/volumes/*`, `/snapshots`, `/settings/*`
- Ported pages use controller routes with an explicit `use` per controller and array syntax (`Route::get('volumes', [VolumeController::class, 'index'])->name('volumes.index')`); new mutation routes are named `resource.method`
- Pages not ported yet use `Route::livewire()` (e.g., `Route::livewire('dashboard', \App\Livewire\Dashboard::class)`)

## Development Workflow

### Git Hooks (Husky)

Pre-commit hook automatically runs:
1. `make lint-fix` - Auto-format code with Laravel Pint
2. `make phpstan` - Run static analysis
3. `make test` - Run all tests in parallel
4. `make lint-js`, `make types-js`, `make test-js` - ESLint/Prettier, TypeScript, Vitest (the last two regenerate Wayfinder and the fixtures first)

Ensure tests pass and code is formatted before committing.

### Commit and PR Titles (changelog)

`CHANGELOG.md` (Keep a Changelog, **one section per minor version** with every entry prefixed by the patch that shipped it, no Unreleased section) is written at release time by the `/changelog` skill, from the commits since the last tag. The app renders it as Markdown at `/changelog` (styled by `.changelog` in `resources/css/app.css`), and `docs/scripts/sync-changelog.js` publishes it as a documentation page. PRs are squash-merged, so the **PR title becomes the commit subject the skill reads**. Write it as a conventional commit, `type(scope)?: description`:

| Title prefix | Changelog section |
|---|---|
| `feat:` | Added |
| `fix:` | Fixed |
| `fix(security):` | Security |
| `perf:`, `refactor:` | Changed (only when an operator would notice; otherwise `chore:`) |
| any type whose description starts with "remove" / "drop" | Removed |
| any type whose description starts with "deprecate" | Deprecated |
| `chore:`, `ci:`, `test:`, `docs:`, `style:`, dependency bumps | skipped |

Breaking changes use `feat!:` / `fix!:` (or a `BREAKING CHANGE:` footer) and render with a **Breaking:** prefix. The PR body keeps explaining the *why*; it becomes the commit body the skill reads for wording. GitHub appends `(#NNN)`, which becomes the PR link. Branch names do not matter. Feature PRs must not edit `CHANGELOG.md`: the release step writes it.

### Releasing

`make release VERSION=x.y.z` does everything from a clean, up-to-date `main`:

1. If `CHANGELOG.md` has no `` `x.y.z` `` entries, it runs the `/changelog x.y.z` skill headlessly (`claude -p`), which files the commits since the last tag under the `[x.y]` section tagged with the patch, commits to `main` with `--no-verify` (`main` already passed the hook and the commit only touches `CHANGELOG.md`) and pushes.
2. It re-checks that the entries exist and are on `origin/main`, then tags `vx.y.z` and pushes the tag.
3. The workflows build the Docker images, Helm chart, docs, and the GitHub Release.
4. It runs the `/release-issues x.y.z` skill headlessly, which comments on every issue closed by the release's PRs, pinging the reporters with what changed for them and what they need to do (e.g. update the agent). It skips issues already announced for that version, so rerunning it by hand after a failure is safe; a failure only warns, since the tag is already out.

A release containing a `<type>(agent)!:` commit must open a new minor (`x.y.0`, or a new major): `make release` checks this before anything else and stops on a patch version (see "Agent compatibility" under Agent Mode).

To review the entry before tagging, run `/changelog x.y.z` in Claude Code first; `make release` then finds the entry and only tags. The version is the skill's only argument and it always writes and commits.

### Running a Single Test

```bash
# Filter by test name or class
make test-filter FILTER=test_can_create_database_server
make test-filter FILTER=DatabaseServerTest
```

### Extending the App (new database type, volume type, or notification channel)

These are rare, cross-cutting tasks with a fixed file-by-file checklist each. The step-by-step playbooks live in **[`docs/development/extending.md`](docs/development/extending.md)** to keep this file focused. **Read the matching section there before starting** — each lists every file to touch (core, UI, infrastructure, tests) plus architecture gotchas:

- **Adding a New Database Type** — `DatabaseInterface` + `DatabaseProvider`, dump/restore handlers, a `ConnectionRules` case in `app/Support/DatabaseConnection/` (shared with the API) plus a `resources/js/components/database-server/connections/{type}.tsx` component for the form's connection section, Docker/CI services, fixtures.
- **Adding a New Volume Type** — `BaseConfig` connector + `FilesystemInterface`, `Volume\Form` property, Flysystem adapter, connection-test dataset. (`azure` / Azure Blob Storage is the newest worked example.)
- **Adding a New Notification Channel** — a `NotificationChannelType` case, `NotificationMessage` + `HasChannelRouting` delegation, `NotificationChannelType::configRules()` and the channel dialog's `configFields()` (`resources/js/components/configuration/notification-channel-modal.tsx`), plus a custom channel class or vendor config refresh.

Adding a new **locale** is covered by the Localization section below (kept inline — that guidance applies to any translation work, not just new locales).

### Authorization (Roles & Abilities)

Authorization is built on [silber/bouncer](https://github.com/JosephSilber/bouncer). **Role and ability definitions are global; only role assignments are scoped per organization** (the tenant is `Organization`, a ULID model). So a user can be an Admin in one org and a Viewer in another, while the roles themselves (and what each grants) are shared across the whole app.

- **Scope model**: this is Bouncer's "scoped relations, global role abilities" mode — `Bouncer::scope()->to($org->id)->onlyRelations()->dontScopeRoleAbilities()`. `onlyRelations()` keeps the roles/abilities entities global, `dontScopeRoleAbilities()` keeps the role→ability grants global, and `to($org->id)` scopes only the user↔role assignments (`assigned_roles.scope`). **All three flags must always be applied together** — mixing them is what makes the read path (`$user->can()`) return wrong results. Centralized in `App\Support\BouncerScope` (`apply($orgId)` for the request scope, `ensureFlags()` for definition writes that must not disturb the active scope). The `ScopeBouncer` middleware applies it per request; tests do so in `setupOrgContext()`.
- **Ability catalogue**: a fixed, code-defined enum `app/Enums/Ability.php` — eleven abilities in two groups (`Operations`: run-backups, download-snapshots, delete-snapshots, operate-restores, use-adminer; `Configuration`: manage-database-servers, manage-volumes, manage-agents, manage-backup-settings, manage-notifications, manage-users). Viewing needs no ability (read access comes from org membership). To add one: add the enum case (plus `label()`/`description()`/`group()`), grant it to the relevant built-in roles in the role-seeding migration's `builtInRoles()` map, enforce it in the policy, add the (role, ability) rows to `RoleAbilityMatrixTest`, and add an allow/deny pair at the resource's enforcement boundary (see the testing convention below).
- **Built-in roles**: there is **no `UserRole` enum**. The built-in roles (admin/member/operator/viewer) and their default ability grants are defined literally in `database/migrations/2026_06_26_160000_migrate_organization_roles_to_bouncer.php` (`builtInRoles()`), which is the sole seeder. The `demo` role is not built in: `DemoModeMiddleware` creates it (see the demo-mode note below). A `roles.built_in` boolean column marks them; it is the runtime source of truth for "is this a protected built-in" (`$role->built_in`, used by `RolePolicy@delete`, `DeleteRoleAction` and the Roles screen). There is no `SeedRolesAction`/`BouncerSeeder` — `RefreshDatabase`/`migrate:fresh` seed roles via the migration, and the factory only *assigns* by role-name string.
- **Enforcement**: policies call `$user->can('ability-name')`. Super admins bypass catalogue abilities via a `Gate::before` in `AppServiceProvider::registerBouncer()` (scoped to catalogue ability names only, so `UserPolicy`'s self/last-super-admin guards still apply).
- **Config screens authorize through policies, not inline ability/super-admin checks.** Every Configuration tab (`app/Http/Controllers/Web/Configuration/*`, pages `resources/js/pages/configuration/*` in the persistent `layouts/configuration-layout.tsx`) gates on a policy method (`$user->can('<action>', <Model>::class)`): the controller sends it as a `can.*` prop and the mutation's form request (`app/Http/Requests/Web/Configuration/*`) authorizes with it. The policy method delegates to the governing catalogue ability (or `isSuperAdmin()` for global concerns). This keeps the settings screens uniform with the model-backed ones (Roles/Orgs) even where the "settings" have no dedicated model — the check is attached to a related model's policy. Super admins keep access via the `Gate::before` catalogue bypass (for ability-backed methods) or the `isSuperAdmin()` method body (for global ones).
- **Backup / Notification** are still governed by the `manage-backup-settings` / `manage-notifications` catalogue abilities, but via policies: `BackupSchedulePolicy@manageSettings` (the settings form + cleanup/verify) plus `@create/@update/@delete` (schedule CRUD, shared with the API), and `NotificationChannelPolicy@manage` (channel CRUD + test). Both screens are **viewable by every org member**; forms render read-only for users without the ability (`can.manage` prop → disabled inputs / hidden buttons) and every write endpoint's request authorizes with the policy. The hook scripts (`BackupSchedulePolicy@managePostScripts`, super admins) are neither sent to nor taken from anyone else. Saving runs `UpdateBackupSettingsAction` (restarts the workers when the job timeout changes).
- **`Configuration/Application`**: mostly displays env-driven values (APP_DEBUG, timezone, trusted proxies) read-only, plus one runtime setting — the global `app.adminer_enabled` toggle. Viewable by every member; only **super admins** may change it, via `DatabaseServerPolicy@manageAdminer` (`can.manage` and `UpdateApplicationConfigurationRequest` both use `can('manageAdminer', DatabaseServer::class)` → `isSuperAdmin()`). `DatabaseServerPolicy@adminer` (the separate *use* gate) is two-level: the global `app.adminer_enabled` switch **and** the per-role `use-adminer` ability (or the demo bypass) — disabling the switch blocks Adminer for everyone regardless of ability.
- **Still super-admin-only to *modify* (not catalogue abilities)**: authentication/SSO, role management, and organizations. The `Configuration/Authentication`, `Roles` and `Organizations` screens are all **viewable by every org member** (read-only for non-super-admins; write actions gated); there is **no** view-blocking guard on any of them — every configuration tab renders the same way (viewable, mutations gated). The Authentication tab has no write action; Roles and Organizations use their registered policies (see below).
- **Organizations screen** (`OrganizationController`, `OrganizationMergeController`, list from `OrganizationQuery::visibleTo()`): viewable by all members but the org list is **scoped** — super admins see every org, other members see only the orgs they belong to (so the page never discloses other tenants' names or cross-tenant resource counts). `OrganizationPolicy::viewAny` is `true`; `create`/`update`/`delete` are `isSuperAdmin()` (with `update`/`delete` also returning false for the default org). Each row carries `can.update`/`can.delete` (which encode both the super-admin and non-default checks), and each write request authorizes with the policy (a merge with `delete` on its source). The servers-across-organizations dialog (super admins, `DatabaseServerPolicy@viewAcrossOrganizations`) reads the page's optional `servers` prop, null for anyone else.
- **Runtime mutations**: the Roles screen lives under **Configuration → Roles** (`RoleController`, route `configuration.roles`); it is **viewable by all members** (read-only role → ability mapping, shown as badges) but **mutating roles is reserved for super admins**, enforced by `RolePolicy` (registered against Bouncer's `Silber\Bouncer\Database\Role` in `AppServiceProvider` — there is no custom `App\Models\Role`). `viewAny` is `true`; `create`/`update` are `isSuperAdmin()`; `delete` is `isSuperAdmin() && ! $role->built_in` (so built-in roles are policy-protected from deletion, and each row's `can.delete` hides its delete button). The requests authorize `create`/`update`/`delete`; the page shows the controls from the `can` props. Mutations run through single-purpose actions in `app/Actions/Role/` (`CreateRoleAction`, `UpdateRoleAction`, `DeleteRoleAction` operate on global definitions; `AssignRoleToUserAction` writes the per-org assignment and restores the caller's scope). Each refreshes Bouncer's cache (`Bouncer::refresh()`/`refreshFor()`) so changes apply immediately.
- **Direct user abilities**: the user form (`resources/js/components/user/user-form.tsx`, saved through `UserController` and `CreateUserAction` / `UpdateUserAction`) can grant abilities to a user *on top of* their role, per-org, via `SyncUserAbilitiesAction` (stored as user-scoped rows in `permissions`; read with `User::directAbilitiesIn($org)`). These are additive — effective abilities = role abilities + direct abilities. Setting them requires the `manage-users` ability (the requests' `abilities()` accessor in `App\Http\Requests\Web\User\Concerns\SavesUser` returns null without it, so the actions leave them untouched; the page's `can.manageAbilities` shows the toggle grid). This is deliberate: a `manage-users` holder can already reach every catalogue ability by assigning the Admin role, so granting direct abilities — including to themselves — adds no privilege beyond that. Granting `super_admin` stays separately gated (only a super admin's request passes the flag; the checkbox shows on `can.superAdmin`), and the accepted self-escalation is documented in `docs/user-guide/permissions.md` and locked by a test in `tests/Feature/Web/User/UserControllerTest.php`. The toggle grid is the shared React `AbilityToggles` (`resources/js/components/ability-toggles.tsx`, groups from `AbilityResource::groups()`); the Roles screen uses it too.
- **Role helpers on `User`**: `roleNameIn($org)` / `roleNamesIn($org)` (role names assigned in an org), `isAdmin()` (super admin or org `admin`), `isDemo()` (demo mode is enabled **and** the email is `User::DEMO_EMAIL` — not a role). There is no `roleIn()`/`canOperate()` — check the specific ability instead.
- **Demo mode**: when `app.demo_mode` is on, `DemoModeMiddleware` lazily creates the demo user (`User::DEMO_EMAIL`, a fixed const) and a custom (not built-in) **`demo`** role granting operate-restores, delete-snapshots and download-snapshots, and assigns that role to the user. `User::isDemo()` keys off demo-mode + that email, independent of roles. The demo user is read-only on config (the `demo.readonly` route middleware, `BlockDemoWrites`, answers their saves with a `demo_notice`) but **can run backups/restores** because those policies grant `$user->isDemo() || $user->can(...)` (`DatabaseServerPolicy@backup/@restore`, `RestorePolicy@create/update/delete/run`). Its snapshot deletes are a no-op, decided at the edges: the Snapshots page shows a demo toast, and the API answers with the count it would have deleted without calling `DispatchSnapshotDeletionAction`. It's also blocked from profile/password/2FA settings by the middleware.
- **Testing authorization (by ability, never role)**: roles are runtime-editable, so permission tests **actor and name by ability, never role**. Three `UserFactory` actors, all on a no-grant `viewer` baseline + per-org direct abilities: `withAbilities([X])` proves X is *sufficient* (happy path); `withAllAbilitiesExcept(X)` proves X is *necessary* (deny case — holds every other ability and is still forbidden, far stronger than an empty grant); `withAbilities([])` is the zero-ability actor for pure-view tests (viewing needs no ability). Cover each guarded boundary (Livewire / HTTP / API) with an allow + deny pair **named for the ability** — e.g. `manage-volumes allows …` / `without manage-volumes, … is forbidden` — never `org admin can …`. Don't gate permission tests on `->viewer()` / `->create(['role' => …])`; role/super-admin helpers remain only for super-admin-scoped screens (organizations/auth/roles, `isAdmin`/`isSuperAdmin`), demo behaviour (`isDemo`), and the role→ability seed guardrail `RoleAbilityMatrixTest`. A test that 422s on validation before `authorize()` needs no specific actor.
- **ULID gotcha**: `users.id` is a BIGINT, but the Bouncer *scope* is an `Organization` ULID, so the `scope` columns in the published Bouncer migration are `string(26)` (see `database/migrations/*_create_bouncer_tables.php`). The column carries the org id on `assigned_roles` and stays null on the global roles/abilities rows; `roles.name` is uniquely indexed (global). The user/role entity morphs stay BIGINT.
- **Important**: do **not** register a custom `App\Models\Role` extending Bouncer's model — it breaks Livewire v4 component hydration. Use Bouncer's `Role` directly; PHPStan column/property errors for it (including `built_in`) are ignored via `phpstan.neon`.
- **Extension points (not yet implemented)**: resource-scoped abilities (`->to('manage', $backup)`) — the object morph columns are already widened to string for this.

### Frontend (Inertia + React)

The `inertia-frontend` skill is the reference (where things live, kit, hooks, forms, tests, and the checklist for porting a Livewire domain). The rules that apply everywhere:

- **Controllers** (`App\Http\Controllers\Web\<Domain>`) expose only resource methods or `__invoke`, resolve a form request, call one action or query, and return `Inertia::render('<domain>/<method>', …)` or a redirect with a toast (`App\Http\Toast::success(__('…'))`). A non-CRUD verb is its own noun controller (`VolumeConnectionTestController@store`). `tests/Unit/ArchitectureTest.php` enforces the shape.
- **Form requests** (`App\Http\Requests\Web\<Domain>\(List|Show|Create|Update|Delete)…Request`) authorize through the existing policies and validate every input, index query parameters included (`ListsRecords`).
- **Props** come from `App\Http\Resources\Web\*` classes extending `WebResource`, never the API resources and never models. Permissions are booleans computed by policies (`can.create`, per row `can.update`); expensive props are closures; secrets never go in props. Shared navigation permissions are under `auth.can`.
- **Pages** are named after the controller method (`VolumeController@index` → `volume/index`, enforced by `inertia.testing.ensure_pages_exist`) and export their `Props` type. Routes come from Wayfinder (`@/routes/…`, `@/actions/…`), never string URLs.
- **Translations**: `__()` / `trans_choice()` from `@/lib/i18n` with a literal key, never at module scope; the string exporter scans TSX. Keep moved keys byte for byte.
- **Tests**: edge tests in `tests/Feature/Web/<Domain>/<Controller>Test.php` (the happy path calls `exportPageFixture()`), React tests in `tests/js/` rendered from those fixtures. No browser tests.
- **Coexistence** until the last Livewire page is gone: `resources/js/lib/inertia-pages.ts` lists the Inertia paths (the React sidebar links others with a full page load), the Blade sidebar links ported pages without `wire:navigate`, and `LeaveInertiaForLivewirePages` turns an Inertia visit's redirect to a Livewire page into a full page load.
- **Demo mode** writes are blocked by the `demo.readonly` route middleware (`BlockDemoWrites`), which answers with `back()` and the demo notice toast.

### Working with Livewire Components (pages not ported yet)

- Public properties are automatically bound to views
- Use `#[Validate]` attributes or Form objects for validation
- Call `$this->validate()` before processing data
- Feedback messages use `App\Traits\Toast` (`$this->success(...)`, `$this->error(...)`), never `Mary\Traits\Toast`, whose public helpers become client-callable actions. See the `mary-ui` skill.
- Return `$this->redirect()` with `navigate: true` for SPA-like navigation
- Blade files contain only view markup; all PHP logic is in component classes

### Working with Mary UI Components

The `mary-ui` skill is the reference (props per installed version, patterns, gotchas). The rules that apply to every view:

- Translated attributes use `:attr` bindings (`:label="__('Host')"`), never `label="{{ __('Host') }}"`, which double-encodes (see "Avoiding HTML Encoding Artifacts" below).
- Every `<x-button>` / `<x-menu-item>` whose `wire:click` calls a method takes the bare `spinner` prop; a `$set('x', …)` / `$toggle('x')` click takes `spinner="x"` instead. The skill covers submit buttons and the other cases.

### Resource Index Pages

New index pages are Inertia pages following `VolumeController@index` + `resources/js/pages/volume/index.tsx`: a `List…Request` using `ListsRecords`, a paginated Web resource collection, `useIndexFilters` and the `DataTable` kit component with typed column render functions.

### Localization

The app uses Laravel's JSON translation files with the `__('...')` helper. Keys are the English source strings themselves. Translations live in `lang/{locale}.json`, available locales are defined in `config/app.php` under `available_locales`, and the `SetLocale` middleware (`app/Http/Middleware/SetLocale.php`) resolves locale from cookie, then browser `Accept-Language`, then `config('app.locale')`.

#### `make update-translation`

Translations are kept in step with the code by one command, which runs five steps (only the third calls an API):

1. `translatable:export en` (kkomelin/laravel-translatable-string-exporter) scans `app/` and `resources/` for `__()`, `trans_choice()` and `@lang()` and rewrites **`lang/en.json`**, the generated, committed inventory of every translatable string. English is the key *and* the value; nothing changes at runtime.
2. `translations:sync` (`app/Console/Commands/TranslationsSyncCommand.php`) prunes keys the code no longer uses from each target locale. It **never adds a key**, so "missing" always means "not translated yet" rather than "filled with English".
3. `ai-translator:translate-json` (kargnas/laravel-ai-translator) sends only the keys a locale is missing to Claude, and its own validator retries a chunk that drops a `:placeholder`. Config lives in `config/ai-translator.php`; the `additional_rules` there are the machine-readable form of the conventions below.
4. `translations:sync` again, to strip the `_comment` banner the translator writes into every file and restore `en.json` key order and formatting.
5. `translations:sync --check` writes nothing and fails when a locale is out of sync, so drift is visible without an API key.

`make check-translation` runs steps 1 and 5 only -- no API key, no cost. Both packages are dev dependencies; nothing in this pipeline runs in production.

The API key is read from `.env.local` in the main checkout (gitignored, one `ANTHROPIC_API_KEY=...` line; worktrees use the main checkout's). The Makefile forwards it into the container with a bare `-e ANTHROPIC_API_KEY`, so it never reaches a command line. Target locales are the `LOCALES` variable at the top of the `Makefile`.

**Do not use `ai-translator:find-unused`.** Its scanner regex cannot match keys containing `)` or `'` (47 of ours), reports them as unused, and deletes them with `--force`. Pruning is `translations:sync`'s job.

#### Strings the exporter cannot see

`#[Title('...')]` attributes cannot hold a `__()` call, so the layouts translate `$title` at render time and the title strings are listed in `lang/persistent-strings.json`. Anything else built dynamically belongs in that file too.

Deliberately **not** translated: API, CLI and MCP responses, backup/restore job-log lines, and enum `label()` values (see `docs/development/extending.md`).

#### Adding a New Locale

1. Add the locale to `config/app.php` in the `available_locales` array (key = locale code, value = display label)
2. Add it to `LOCALES` in the `Makefile`, and add any locale-specific rules (quotation marks, plural behaviour) to `additional_rules` in `config/ai-translator.php`
3. Create an empty `lang/{locale}.json` containing `{}` and run `make update-translation`

All `__('...')` keys not present in a JSON file fall back to the key itself (English).

#### Avoiding HTML Encoding Artifacts

Blade's `{{ }}` runs `htmlspecialchars()`, which encodes certain ASCII characters into HTML entities. This causes two types of issues:

**In translation values** — use Unicode equivalents instead of these ASCII characters:

| ASCII | Encoded as | Use instead | Example |
|-------|-----------|-------------|---------|
| `'` (U+0027) | `&#039;` | `'` (U+2019, right single quotation mark) | French: `l'application` |
| `"` (U+0022) | `&quot;` | `«»` (U+00AB/U+00BB) or `""` (U+201C/U+201D) | French: `« auto »`, German: `„Wert"` |
| `&` (U+0026) | `&amp;` | Rephrase to avoid, or use `et`/`und`/`y`/etc. | |

This mostly affects languages that use apostrophes heavily (French, Italian, Catalan, Irish) and languages with special quotation mark conventions (German, French, Polish, etc.).

**In Blade component attributes** — use `:attr` binding (dynamic syntax) instead of `{{ }}` interpolation when passing translated strings to component attributes. The `{{ }}` syntax double-encodes special characters because the component escapes the value again when rendering:

```blade
{{-- Bad: double-encodes & ' " in translated values --}}
<x-header title="{{ __('Appearance & Language') }}" />

{{-- Good: passes raw PHP value, component handles escaping once --}}
<x-header :title="__('Appearance & Language')" />
```

#### Technical Terms — Do Not Over-Translate

Keep universally understood technical terms in English across all locales. Translating them produces verbose, unnatural text that can break UI layouts (especially in badges, table cells, and buttons).

Terms that must stay in English: **Backup**, **Restore**, **Snapshot(s)**.

These are standard industry jargon that developers worldwide understand regardless of language. For example, Spanish devs say "hacer un backup", not "hacer una copia de seguridad". When adding a new locale, keep these terms in English — both as standalone labels and within compound phrases (e.g., "archivo de backup", not "archivo de copia de seguridad").

#### Updating an Existing Locale

Run `make update-translation`. Never hand-edit `lang/en.json` (it is generated) and never add keys to a target locale by hand -- a key present with an English value looks translated to every check we have.

## Important Files

- `.env.example` - Environment template (copy to `.env`)
- `Makefile` - Convenient development commands
- `.husky/pre-commit` - Git pre-commit hooks
- `phpunit.xml` - Test configuration
- `vite.config.js` - Asset bundling configuration
- `composer.json` - Contains helpful script shortcuts (`composer test`, `composer setup`)
- `docker-compose.yml` - Defines services: php (FrankenPHP), queue worker, mysql, postgres, redis

## Communication Conventions

- When drafting GitHub responses (issue/PR comments, replies), do not use em dashes (`—`). Rephrase with commas, parentheses, or separate sentences instead.
- Keep GitHub responses concise. Get to the point and avoid unnecessary verbosity.
===

<laravel-boost-guidelines>
=== foundation rules ===

# Laravel Boost Guidelines

The Laravel Boost guidelines are specifically curated by Laravel maintainers for this application. These guidelines should be followed closely to ensure the best experience when building Laravel applications.

## Foundational Context

This application is a Laravel application running on PHP 8.5. You are an expert with the Laravel ecosystem. Always use the APIs that match the installed major version of each package — do not assume a version.

Before relying on a package's API, confirm its installed version:
- PHP packages: run `composer show --direct` to list direct dependencies with versions, or `composer show <vendor/package>` for a single package.
- JS packages: check `package.json` for the installed versions.

## Skills Activation

This project has domain-specific skills available in `**/skills/**`. You MUST activate the relevant skill whenever you work in that domain—don't wait until you're stuck.

## Conventions

- You must follow all existing code conventions used in this application. When creating or editing a file, check sibling files for the correct structure, approach, and naming.
- Use descriptive names for variables and methods. For example, `isRegisteredForDiscounts`, not `discount()`.
- Check for existing components to reuse before writing a new one.

## Verification Scripts

- Do not create verification scripts or tinker when tests cover that functionality and prove they work. Unit and feature tests are more important.

## Application Structure & Architecture

- Stick to existing directory structure; don't create new base folders without approval.
- Do not change the application's dependencies without approval.

## Frontend Bundling

- If the user doesn't see a frontend change reflected in the UI, it could mean they need to run `npm run build`, `npm run dev`, or `composer run dev`. Ask them.

## Documentation Files

- You must only create documentation files if explicitly requested by the user.

## Replies

- Be concise in your explanations - focus on what's important rather than explaining obvious details.

=== boost rules ===

# Laravel Boost

## Tools

- Laravel Boost is an MCP server with tools designed specifically for this application. Prefer Boost tools over manual alternatives like shell commands or file reads.
- Use `database-query` to run read-only queries against the database instead of writing raw SQL in tinker.
- Use `database-schema` to inspect table structure before writing migrations or models.
- Use `get-absolute-url` to resolve the correct scheme, domain, and port for project URLs. Always use this before sharing a URL with the user.
- Use `browser-logs` to read browser logs, errors, and exceptions. Only recent logs are useful, ignore old entries.

## Searching Documentation (IMPORTANT)

- Use `search-docs` before changes that depend on Laravel ecosystem APIs, behavior, configuration, or version-specific syntax. Skip it for copy-only edits and other changes where package documentation is irrelevant. Reuse sufficient results already in context instead of searching again.
- Pass a `packages` array to scope results when you know which packages are relevant.
- Use multiple broad, topic-based queries: `['rate limiting', 'routing rate limiting', 'routing']`. Expect the most relevant results first.
- Do not add package names to queries because package info is already shared. Use `test resource table`, not `filament 4 test resource table`.

### Search Syntax

1. Use words for auto-stemmed AND logic: `rate limit` matches both "rate" AND "limit".
2. Use `"quoted phrases"` for exact position matching: `"infinite scroll"` requires adjacent words in order.
3. Combine words and phrases for mixed queries: `middleware "rate limit"`.
4. Use multiple queries for OR logic: `queries=["authentication", "middleware"]`.

## Project Rules

- This project contains committed, area-grouped rules in `.ai/rules` when that directory exists (settled decisions, non-obvious traps, standing constraints). Framework and package guidelines that only apply to specific paths (testing, frontend, components) also live there, under `.ai/rules/boost` — this is not just recorded decisions, it is load-bearing guidance you have not seen inline. Before you enter plan mode or create/edit any file, you MUST first: open @.ai/rules/index.md (it maps file globs to rule files), read every rule file whose globs cover the path(s) in scope, and run `grep -rin 'keyword' .ai/rules` to catch what a path match alone misses. Do not write code until you have read and are following every matching rule. If `.ai/rules` does not exist, continue without it.
- Record a rule with `record-rule` only when the user explicitly asks for one. Instructions for the work at hand are not rules, no matter how emphatic: "remove this typo", "use X here" are work to do, not rules to record. Never record a rule on your own initiative, as a byproduct of a change, or to summarize what you just did. When the user does ask, pass a `glob` (e.g. `app/Http/Controllers/**`), a short `title`, and a few-line `note`. Use `record-rule` rather than your native memory or notes tool, because native memory is personal and session-scoped, while only `.ai/rules` is shared with the team and persists in the repo.

## Artisan

- Run Artisan commands directly via the command line (e.g., `php artisan route:list`). Use `php artisan list` to discover available commands and `php artisan [command] --help` to check parameters.
- Inspect routes with `php artisan route:list`. Filter with: `--method=GET`, `--name=users`, `--path=api`, `--except-vendor`, `--only-vendor`.
- Read configuration values using dot notation: `php artisan config:show app.name`, `php artisan config:show database.default`. Or read config files directly from the `config/` directory.

## Tinker

- Execute PHP in app context for debugging and testing code. Do not create models without user approval, prefer tests with factories instead. Prefer existing Artisan commands over custom tinker code.
- Always use single quotes to prevent shell expansion: `php artisan tinker --execute 'Your::code();'`
  - Double quotes for PHP strings inside: `php artisan tinker --execute 'User::where("active", true)->count();'`

=== php rules ===

# PHP

- Always use curly braces for control structures, even for single-line bodies.
- Use PHP 8 constructor property promotion: `public function __construct(public GitHub $github) { }`. Do not leave empty zero-parameter `__construct()` methods unless the constructor is private.
- Use explicit return type declarations and type hints for all method parameters: `function isAccessible(User $user, ?string $path = null): bool`
- Follow existing application Enum naming conventions.
- Prefer PHPDoc blocks over inline comments. Only add inline comments for exceptionally complex logic.
- Use array shape type definitions in PHPDoc blocks.

=== deployments rules ===

# Deployment

- Laravel can be deployed using [Laravel Cloud](https://cloud.laravel.com/), which is the fastest way to deploy and scale production Laravel applications.
- Activate the `deploying-to-cloud` skill whenever deploying to Laravel Cloud, configuring Cloud environments or resources, using the Cloud CLI, or troubleshooting Cloud deployments.

=== tests rules ===

# Test Enforcement

- Add or update tests for behavior and logic changes when a test provides meaningful regression coverage.
- Pure copy, styling, and layout-only changes do not require new or updated tests.
- When test coverage applies, run the affected tests and ensure they pass.
- Test the changed behavior and its important failure modes, but do not add tests beyond them.
- Read the `testing-best-practices` skill before writing tests.

=== inertia-laravel/core rules ===

# Inertia

- Inertia creates fully client-side rendered SPAs without modern SPA complexity, leveraging existing server-side patterns.
- Components live in `resources/js/pages` (unless specified in `vite.config.js`). Use `Inertia::render()` for server-side routing instead of Blade views.
- ALWAYS use `search-docs` tool for version-specific Inertia documentation and updated code examples.
- IMPORTANT: Activate `inertia-react-development` when working with Inertia client-side patterns.

# Inertia v3

- Use all Inertia features from v1, v2, and v3. Check the documentation before making changes to ensure the correct approach.
- New v3 features: standalone HTTP requests (`useHttp` hook), optimistic updates with automatic rollback, layout props (`useLayoutProps` hook), instant visits, simplified SSR via `@inertiajs/vite` plugin, custom exception handling for error pages.
- Carried over from v2: deferred props, infinite scroll, merging props, polling, prefetching, once props, flash data.
- When using deferred props, add an empty state with a pulsing or animated skeleton.
- Axios has been removed. Use the built-in XHR client with interceptors, or install Axios separately if needed.
- `Inertia::lazy()` / `LazyProp` has been removed. Use `Inertia::optional()` instead.
- Prop types (`Inertia::optional()`, `Inertia::defer()`, `Inertia::merge()`) work inside nested arrays with dot-notation paths.
- SSR works automatically in Vite dev mode with `@inertiajs/vite` - no separate Node.js server needed during development.
- Event renames: `invalid` is now `httpException`, `exception` is now `networkError`.
- `router.cancel()` replaced by `router.cancelAll()`.
- The `future` configuration namespace has been removed - all v2 future options are now always enabled.

=== laravel/core rules ===

# Do Things the Laravel Way

- Use `php artisan make:` commands to create new files (i.e. migrations, controllers, models, etc.). You can list available Artisan commands using `php artisan list` and check their parameters with `php artisan [command] --help`.
- If you're creating a generic PHP class, use `php artisan make:class`.
- Pass `--no-interaction` to all Artisan commands to ensure they work without user input. You should also pass the correct `--options` to ensure correct behavior.

### Model Creation

- When creating new models, create useful factories and seeders for them too. Ask the user if they need any other things, using `php artisan make:model --help` to check the available options.

## APIs & Eloquent Resources

- For APIs, default to using Eloquent API Resources and API versioning unless existing API routes do not, then you should follow existing application convention.

## URL Generation

- When generating links to other pages, prefer named routes and the `route()` function.

## Testing

- When creating models for tests, use the factories for the models. Check if the factory has custom states that can be used before manually setting up the model.
- Faker: Use methods such as `$this->faker->word()` or `fake()->randomDigit()`. Follow existing conventions whether to use `$this->faker` or `fake()`.
- When creating tests, make use of `php artisan make:test [options] {name}` to create a feature test, and pass `--unit` to create a unit test. Most tests should be feature tests.

## Vite Error

- If you receive an "Illuminate\Foundation\ViteException: Unable to locate file in Vite manifest" error, you can run `npm run build` or ask the user to run `npm run dev` or `composer run dev`.

=== wayfinder/core rules ===

# Laravel Wayfinder

Use Wayfinder to generate TypeScript functions for Laravel routes. Import from `@/actions/` (controllers) or `@/routes/` (named routes).

=== livewire/core rules ===

# Livewire

- Livewire allows you to build dynamic, reactive interfaces in PHP without writing JavaScript.
- You can use Alpine.js for client-side interactions instead of JavaScript frameworks.
- Keep state server-side so the UI reflects it. Validate and authorize in actions as you would in HTTP requests.

=== pint/core rules ===

# Laravel Pint Code Formatter

- If you have modified any PHP files, you must run `vendor/bin/pint --dirty --format agent` before finalizing changes to ensure your code matches the project's expected style.
- Do not run `vendor/bin/pint --test --format agent`, simply run `vendor/bin/pint --format agent` to fix any formatting issues.

=== pest/core rules ===

# Pest

- This project uses Pest. Create tests with `php artisan make:test --pest {name}`.
- Do not include the test suite directory in `{name}`. Use `SomeFeatureTest`, not `Feature/SomeFeatureTest`.
- Read the `testing-best-practices` skill for guidance on coverage, naming, structure, dependency isolation, and review.
- Do not delete tests or test files without approval. They are part of the application.

## Running Tests

- Run the narrowest set of tests that covers the change. Pass a file path or `--filter=testName` to `php artisan test --compact`.
- Rerun a test after each change to it.
- Run `vendor/bin/pest` to call the test runner directly. It accepts the same file path and `--filter=testName` arguments.
- After the feature tests pass, ask the user to run the complete suite with `php artisan test --compact`.

=== inertia-react/core rules ===

# Inertia + React

- IMPORTANT: Activate `inertia-react-development` when working with Inertia React client-side patterns.

=== pestphp/pest-plugin-agent/core rules ===

## Pest Agent Plugin

`vendor/bin/pest --agent="<code>"` runs a one-off Pest assertion without creating a test file — the fastest way to verify that a change actually works (a route response, a model relationship, a rendered page, a form submission, mail firing, a screenshot, JavaScript errors, and so on).

### ALWAYS load the skill first

Whenever the user asks you to check, verify, confirm, or "make sure" something **works** — and it can be exercised on a route, page, form, model, job, mail, notification, or screenshot — you **MUST** load the **`pest-plugin-agent` skill before doing anything else**. Do not reach for a shell command, a throwaway test file, or manual reasoning first. This includes prompts like "verify the login form works", "did my change break X", "screenshot the homepage", "check this route returns 200", "make sure the mail fires", "is the form working", or any behavioral check after a Blade, Livewire, CSS, or JS change. Load the skill, then follow it exactly.

### NEVER fight shell escaping — use SINGLE outer quotes

Inline the snippet, but wrap it in **single** quotes, not double. Single quotes tell the shell to interpret nothing, so `$variables`, `\App\Models\User`, backticks, and `!` all pass through to PHP literally — **there is nothing to escape.** Use double quotes for PHP string literals inside:

```bash
vendor/bin/pest --agent='$user = \App\Models\User::factory()->create(); visit("/login")->type("email", $user->email)->press("Log in")->assertPathIs("/dashboard");'
```

Double outer quotes are the trap the shell springs on you — `--agent="…$user…"` makes the shell interpolate `$user` to nothing. Never do that, and never hand-escape `\$`.

The one thing single quotes can't contain is a literal single quote (an apostrophe in the PHP). Only then, fall back to a file: **Write** the snippet to a `.php` file (plain body statements — no `<?php`, no `use`, fully qualified class names) and run `vendor/bin/pest --agent="$(cat /path/to/snippet.php)"`. `"$(cat …)"` passes the contents verbatim without re-parsing. The plugin resolves the test suite's `uses`/namespace itself, so the file's location does not matter (a scratch/temp path is fine — it need not live under `tests/`).

### Browser checks require the browser plugin — ask before installing

Whenever the request can only be answered in a real browser — "does login work", "is the page responsive", "screenshot the homepage", "check the mobile layout", "does the button click through", "are there JS/console errors", or any visual/interaction check — the `visit()` browser API is needed. It comes from a **separate** package, `pestphp/pest-plugin-browser`, which is powered by Playwright.

If `visit()` is undefined (or the package is not installed), **do not install it silently — ask the user for permission first**, since it pulls in Node/Playwright dependencies and downloads browser binaries. Explain that the browser check needs it and confirm before running these commands:

```bash
composer require pestphp/pest-plugin-browser --dev   # the browser plugin (needs Node.js)
npm install playwright@latest                         # Playwright driver
npx playwright install                                # download the browser binaries
```

Once the user approves and it's installed, add `tests/Browser/Screenshots` to `.gitignore` so captured screenshots aren't committed. Browser assertions then run through the same `vendor/bin/pest --agent='…'` flow:

```bash
vendor/bin/pest --agent='visit("/login")->type("email", "test@example.com")->type("password", "password")->press("Log in")->assertPathIs("/dashboard");'
vendor/bin/pest --agent='visit("/")->on()->mobile()->screenshot(fullPage: false, filename: "home-mobile");'
```

For full usage — backend examples, browser testing, screenshots, responsive checks, combining frontend and backend assertions, RefreshDatabase guidance, and pitfalls — load the **`pest-plugin-agent` skill**.

</laravel-boost-guidelines>
