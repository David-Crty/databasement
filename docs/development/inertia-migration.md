# Migrating the web UI from Livewire to Inertia + React

Status: **done** on the `inertia` branch (all phases, 2026-12-02); the parity ledger was deleted in the last phase, as planned (see its history in git). Written 2026-12-02 against `main` at `02bce013` (v1.11.0).

This document is the brief for the sessions that will execute the migration. It
fixes the decisions, the target architecture, the testing strategy and the order
of work. It deliberately leaves implementation detail to the executor, except
where a wrong choice would be expensive to undo or where two sessions could
otherwise diverge.

**If you are executing this plan:** read sections 1 to 6 fully before writing
code, then work one phase (one PR) per session, in the order of section 7. The
first two phases establish patterns that every later phase copies. When a
pattern is settled, write it into `CLAUDE.md` and the frontend skill (see
7.0), because the next session will not have this conversation.

## 1. Goal and non-goals

Replace Livewire 4 + Mary UI + Alpine with Inertia 3 + React 19 + TypeScript,
styled with the same daisyUI 5 / Tailwind 4 classes Mary UI emits today.

- Same pages, same URLs, same route names, same features, same translations.
- Rendering stays recognisably the same. Not pixel perfect.
- Test coverage is kept, front end included (section 5).
- Clean, componentised code with no duplication, following Laravel, Inertia and
  React conventions (section 4.6).

Out of scope: redesigns, new features, the REST API (`/api/v1/*`), the agent
protocol, MCP, mail templates, Adminer, the Docusaurus site, SSR.

## 2. Decisions already taken

Do not reopen these. The first three are the maintainer's.

| Topic | Decision |
|---|---|
| Rollout | **Integration branch, one switch.** All work lands on `inertia` through PRs; `main` gets one final PR when every page is ported. No release ships a mixed UI. |
| React tests | **Vitest + jsdom + React Testing Library**, with JS coverage reported next to PHP coverage. Not the reference repo's DOM-less style. |
| Browser tests | **None.** No Pest browser plugin, no Playwright. PHP/TS agreement is enforced by contract fixtures instead (5.3). |
| UI kit | Own thin React components over daisyUI classes in `resources/js/components/ui`, modelled on the Mary components in use. No `react-daisyui`. |
| Language | TypeScript, `strict`. |
| Routing helpers | Laravel Wayfinder (typed routes and controller actions), generated files gitignored. |
| Authorization | Policies and Bouncer stay exactly as documented in `CLAUDE.md`. The reference repo's "no policies" rule is **not** adopted. |
| Actions | Existing `App\Actions` conventions stay (verb list, `AsObject`/`AsFake`, `X::run()`). Controllers call the same actions the Livewire components call today. |
| SSR | None. The app is behind a login; the image keeps no Node runtime. |
| Package manager | npm, as today. |

Approving this plan approves the dependency changes in 4.1.

## 3. What exists today

| | |
|---|---|
| Livewire classes | 83 files, about 10,000 lines in `app/Livewire` (pages, modals, form objects, concerns, per-type rule classes) |
| Blade | 135 files, about 9,500 lines (33 local components, 2 layouts, 8 Fortify auth views) |
| Full-page routes | 31 `Route::livewire()` routes, plus the invitation page and the Fortify views |
| Tests | 210 files, about 1,600 tests. **39 files (about 450 tests) drive the Livewire harness**; the rest test actions, API, MCP, agent, services and are untouched |
| Translations | 1,188 keys in `lang/en.json`, 5 target locales, keys are the English strings |
| Mary components in use | about 30 (button, icon, input, alert, select, card, password, header, badge, modal, menu, checkbox, table, loading, toggle, popover, textarea, tabs, collapse, choices-offline, range, nav, main, toast, form, hr) |

What makes this migration tractable: the business logic already lives in
`App\Actions`, reads in `App\Queries`, and authorization in policies. The
Livewire components are mostly edge code (validation, authorization, state for
the view, toasts). That edge is what gets rewritten.

Where the real work is:

- `DatabaseServer/Form.php` (1,361 lines): type-dependent fields, SSH tunnel
  modes, a dynamic list of backup configurations, connection and SSH tests,
  database discovery, SSH key generation, dump command preview, agent and
  notification selection.
- `Restore/Modal.php` (494 lines): a three-step wizard opened from three
  different pages, with a paginated, filtered snapshot picker.
- `Snapshot/Index.php` (388 lines): polling, inline comment editing, locks,
  downloads, deletion, logs and cancellation.
- Server round trips that Livewire made implicit and Inertia makes explicit:
  `wire:model.live` (105 uses), lazy components (9), polling (4), cross-component
  events (5 event names), `$wire`-entangled modals.

## 4. Target architecture

The reference is <https://github.com/dev-null-sh/dev-null.sh> (looked at commit
`baa02bb`). Section 8 lists what is taken from it and what is not.

### 4.1 Dependencies

Add (composer): `inertiajs/inertia-laravel` ^3, `laravel/wayfinder`.

Add (npm): `@inertiajs/react` ^3, `react`, `react-dom` ^19, `typescript`,
`@types/react`, `@types/react-dom`, `@vitejs/plugin-react`,
`@laravel/vite-plugin-wayfinder`, `@heroicons/react`, `clsx`, `tailwind-merge`.
Dev: `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`,
`@testing-library/user-event`, `@testing-library/jest-dom`, ESLint (flat config,
`typescript-eslint`, `react-hooks`, `jsx-a11y`), Prettier with
`prettier-plugin-tailwindcss`.

Add only if a component needs it: `@headlessui/react` (accessible combobox,
listbox, popover behaviour that daisyUI's CSS-only versions do not give).

Remove in the last phase: `livewire/livewire`, `robsontenorio/mary`,
`blade-ui-kit/blade-icons`, `codeat3/blade-devicons`,
`davidhsianturi/blade-bootstrap-icons`, `axios` (unused once Livewire is gone),
`config/livewire.php`, the published Livewire pagination view. Keep `chart.js`
and `copy-to-clipboard` (the Clipboard API needs a secure context and many
installs run on plain HTTP).

Run `make install` after the composer changes so `boost:update` pulls the
Inertia and Wayfinder guidelines and skills.

### 4.2 Backend edge

**Controllers** in `App\Http\Controllers\Web\<Domain>\`.

- Only the seven resource methods, or a single `__invoke`. A verb that is not
  CRUD becomes its own noun controller: "run a backup now" is
  `DatabaseServerBackupController@store`, "cancel a job" is
  `BackupJobCancellationController@store`, "test a volume connection" is
  `VolumeConnectionTestController@store`.
- Thin: resolve the form request, call one action or query, return a response.
  No validation, no authorization logic, no query building in the controller.
- Reads return `Inertia::render('<domain>/<method>', [...])`. Mutations call
  `X::run(...)`, flash a toast and return `to_route(...)` or `back()`.

**Form requests** in `App\Http\Requests\Web\<Domain>\`, one per endpoint,
including `index` and `show`: `List…Request`, `Show…Request`, `Create…Request`,
`Update…Request`, `Delete…Request`.

- `authorize()` delegates to the existing policy
  (`$this->user()->can('update', $this->route('volume'))`). Viewing needs no
  ability, so list and show requests authorize by membership as today.
- `rules()` covers all input, including the filter, sort and page query
  parameters of index pages (sort column allow-list included).
- Typed accessor methods interpret input (`$request->search()`,
  `$request->sort()`), so controllers never touch raw input.
- Validation rules that the REST API also needs have one source. Today some of
  them live under `App\Livewire` (`Volume\Connectors\*Config`,
  `DatabaseServer\Connection\*ConnectionRules`) and are tied to the Livewire
  `Form` objects. Move them to a neutral namespace in an existing folder, make
  them take plain input instead of a `Form`, and have both the API and the web
  requests use them. Update `VolumeType::configClass()` and
  `docs/development/extending.md` accordingly.

**Props.** Models are never passed to `Inertia::render` and never changed to
suit a page.

- Each page shapes its props through dedicated classes under
  `App\Http\Resources\Web\`. The existing `App\Http\Resources\*Resource` classes
  are the public API contract documented by Scramble: do not reuse or alter
  them for pages.
- Settle the mechanism once in phase 0 and use it everywhere: either
  `JsonResource` subclasses whose single-item form is not wrapped in `data`, or
  readonly DTOs. Either way, do **not** call `JsonResource::withoutWrapping()`:
  it is global and would change the API responses.
- **Permissions are booleans computed by policies on the server**: a page-level
  `can` (`can.create`) and a per-row `can` (`can.update`, `can.delete`). The
  client never derives a permission from a role, an ability name or a flag, so
  policy logic exists in one place. Every mutation endpoint re-authorizes.
- Every prop that costs a query is a closure, so partial reloads and polls only
  compute what they ask for.
- Never put a stored secret in a prop. Edit forms keep today's "leave blank to
  keep" behaviour. Values shown once (new API token, agent token and install
  command, invitation link, 2FA setup key, recovery codes) travel as flash data,
  which Inertia does not keep in browser history. Enable history encryption in
  `config/inertia.php` and clear history on logout.

**Shared props** (`HandleInertiaRequests::share`), all lazy:

- `auth.user` (id, name, email, `isSuperAdmin`, `isDemo`, `isOAuth`) and the
  `can` booleans the navigation needs.
- `organization` (current) and the switchable list.
- `nav` counters behind the sidebar badges (running snapshots and restores,
  agents), polled by the layout with a partial reload.
- `app`: name, locale, available locales, timezone, demo mode, feature flags
  (2FA available, OAuth-only), repository URL, version.
- The "new version available" check that `VersionStatus` does lazily today:
  deferred and cached, never on the critical path.

**Toasts** are `Inertia::flash('toast', ['type' => ..., 'message' => ...])`,
shown by one global listener (4.3). `App\Traits\Toast` and
`SurfacesValidationErrors` disappear with Livewire.

**Demo mode.** `BlocksDemoWrites` becomes a route middleware (or a shared form
request concern) that answers a blocked write with `back()` and the demo
notice toast. Behaviour for backups, restores and snapshot deletion stays as
described in `CLAUDE.md`.

**Auth pages.** Fortify stays. Its view callbacks in `FortifyServiceProvider`
return `Inertia::render('auth/…')` instead of Blade views, keeping the guards
that are there (first-user redirect, OAuth-only 404s). Prefer Fortify's own
endpoints for 2FA, password and profile over hand-written controllers.

**Errors.** One React error page for 403, 404, 500 and 503. A 419 becomes
`back()` with a "page expired" toast.

**Routes.** `routes/web.php` keeps every URL and route name. `Route::livewire`
lines become controller routes with an explicit `use` per controller and array
syntax; new mutation routes follow `resource.method` naming.

**JSON endpoints.** A widget that needs server data without navigating (4.4)
calls a session-authenticated web route that returns JSON. These are not part of
`/api/v1`, are not documented by Scramble, and follow the same controller and
form request rules.

### 4.3 Front end

```
resources/js/
  app.tsx            createInertiaApp, page resolver, providers
  pages/             <domain>/<method>.tsx, one per controller read method
  layouts/           app-layout, auth-layout, configuration-layout, settings-layout
  components/ui/     the kit: button, input, select, modal, data-table, ...
  components/        app components shared by 2+ pages (job-status-indicator, ...)
  hooks/             use-flash-toast, use-index-filters, use-confirm, ...
  lib/               i18n, format, cn, pure helpers
  types/             hand-written prop types, shared props and flash augmentation
tests/js/            mirrors resources/js (pages/, components/, lib/)
```

- **Pages** are named after the controller method: `VolumeController@index`
  renders `volume/index`. `inertia.testing.ensure_pages_exist` is on, so a PHP
  test fails when the page file is missing.
- **Layouts** are persistent and set per page (`Index.layout = AppLayout`, or
  `[AppLayout, ConfigurationLayout]`), which also replaces `@persist`.
- **UI kit.** One component per Mary component in use, same daisyUI classes,
  typed variant props, `className` passthrough merged with `cn()`. Modal uses
  the native `<dialog>`. `DataTable` takes typed column definitions, renders
  sortable headers, the empty state and Laravel paginator links, and replaces
  `<x-table>` plus `@scope` cells. Build each kit component when the first page
  needs it, not ahead of time.
- **Local Blade components** (`resources/views/components/*`, 33 files) map to
  React components of the same name in `components/`.
- **Icons.** `@heroicons/react`, imported per icon (Mary's `o-` prefix is the
  24px outline set, `s-` solid). No name-to-icon registry: it defeats tree
  shaking. Database and volume type icons come from the SVGs in use today
  (`blade-devicons` plus `resources/svg/devicons`): bring over only the ones
  referenced.
- **Translations.** A small `lib/i18n.ts` exports `__()` and `trans_choice()`
  with Laravel's semantics (key fallback, `:placeholder` replacement, plural
  forms). The active locale's `lang/{locale}.json` is loaded as its own chunk
  through a Vite glob import before the first render; `en` needs no file. The
  function names are kept on purpose so the string exporter can scan TSX (see
  the trap in 6).
- **Formatting.** Dates, relative times and byte sizes have **one**
  implementation each. Read `App\Support\Formatters` and the Preferences page
  first, then either send display strings from the resources or port the
  formatter to `lib/format.ts` (with the app timezone and locale from shared
  props). Whichever is chosen, the visible output stays the same and the other
  side does not keep a copy for the web UI.
- **Toasts.** A small toaster built on daisyUI `toast` and `alert` classes,
  matching today's look and timings, fed by one `router.on('flash')` listener.
- **Theme.** The pre-paint script from `layouts/_theme-init.blade.php` moves
  into the Inertia root template without its Livewire hooks.
- **Charts.** `chart.js` behind one `<Chart>` component that resolves daisyUI
  CSS variables to colours as `app.js` does today.
- **Root template.** `resources/views/app.blade.php` carries the meta tags,
  favicon, theme script and the analytics snippet (`AnalyticsSnippetTest`).

### 4.4 Translating Livewire features

| Livewire today | Inertia + React |
|---|---|
| `wire:navigate` | `<Link>` |
| `#[Title('…')]` | `<Head title={__('…')} />`; the entries in `lang/persistent-strings.json` that only existed for titles go away |
| `#[Url]` filters, `WithPagination`, `sortBy` | Query parameters validated by the `List…Request`; one shared `useIndexFilters` hook does the debounced, state-preserving partial visit. Replaces `FiltersAndPaginates` |
| `wire:model` + `wire:submit` | `<Form {...Controller.store.form()}>` for simple forms, `useForm` for forms with dynamic or nested state |
| `wire:model.live` that only drives the UI (type switches, show/hide, defaults) | React state. The per-type defaults and option lists come as props, not as extra requests |
| `wire:model.live` that needs the server (dump command preview, dependent option lists) | Debounced `useHttp` call to a JSON endpoint, so the logic keeps a single home in PHP |
| "Test connection", "Test SSH", "Load databases", "Generate SSH key" | `useHttp` POST to a JSON endpoint; the result is local component state |
| `$this->success(...)` and friends | `Inertia::flash('toast', …)` |
| `SurfacesValidationErrors` (toast, scroll to and reveal the first invalid field) | One hook used by the long forms |
| `#[Lazy]` components (dashboard cards, connection status, version status) | `Inertia::defer()` props, grouped, rendered inside `<Deferred>` with the existing skeletons |
| `wire:poll` | `usePoll(ms, { only: [...] })`, stopped while the user edits (as the snapshot comment editor does today). Never a full-page reload |
| `$dispatch` / `#[On]` between components | Props and callbacks within a page; after a mutation, a partial reload of the affected props |
| Modal state held on the server (`showModal`, `#[Locked]` ids, `ConfirmsDeletion`) | Local React state plus one shared confirmation modal. The server holds nothing between requests, so every endpoint resolves and authorizes its own target |
| Modals that load data and open from several pages (restore wizard, job logs, backup databases, Adminer) | A self-contained component that fetches through JSON endpoints with `useHttp`, so it does not depend on the host page's controller |
| `<livewire:organization-switcher>`, menu badge components | Shared props, rendered by the layout |
| `@can` in Blade | `can.*` booleans in props |
| `Mary\Table` `@scope` cells | `DataTable` column render functions |
| Alpine (`x-data`, `x-show`, `x-clipboard`) | React state; a `CopyButton` component |

### 4.5 Tooling

- `vite.config.js` becomes TypeScript and gains the React and Wayfinder plugins.
  The entry is `resources/js/app.tsx`; `adminer.css` stays an input.
- `tsconfig.json`: `strict`, `noEmit`, `jsx: react-jsx`, `@/*` path alias.
  A second config covers `tests/js`.
- New Makefile targets, all folded into `make pre-commit` and the husky hook:
  `lint-js` (ESLint + Prettier check), `types-js` (`tsc`), `test-js` (Vitest),
  `wayfinder` (generate helpers), `fixtures` (5.3).
- PHP only runs in Docker and npm runs on the host. The Wayfinder Vite plugin
  shells out to `php artisan wayfinder:generate`, so it must be pointed at the
  container (through the Makefile's `PHP_EXEC`, which also handles worktrees) or
  replaced by the `make wayfinder` target. Solve this in phase 0.

### 4.6 Code quality rules

These are the "clean code" requirements, stated so they can be checked in review.

1. **One pattern per concern.** One way to filter an index page, one way to
   confirm a deletion, one way to show a toast, one way to call a JSON endpoint.
   When a second page needs something, it reuses or extracts; it does not copy.
2. **Rule of two.** Markup or logic used by two pages moves to `components/`,
   `hooks/` or `lib/`. A component used once stays next to its page.
3. **No duplicated server knowledge.** Permissions, validation rules, enum
   labels, option lists and defaults are computed in PHP and sent as props.
   TypeScript does not restate them.
4. **Pages are composition.** A page file wires props to components. Logic that
   can be a pure function goes to `lib/` and gets a plain unit test.
5. **Typed end to end.** No `any`. Page props, shared props and flash data are
   typed; routes come from Wayfinder, never from string literals.
6. **Data arrives with the page.** What the first paint needs is a prop or a
   deferred prop, not a fetch in an effect.
7. **Accessible by construction.** Real buttons, links, labels and dialogs. The
   tests query by role and label, so inaccessible markup is hard to test.
8. **Small files.** A page that grows past a few hundred lines is split by
   section (the database server form is several components, not one).
9. `tests/Unit/ArchitectureTest.php` enforces what can be enforced (5.6).

## 5. Testing strategy

The Livewire harness tested the server logic and the rendered Blade in one
call. Inertia splits that in two, and the plan keeps both halves covered.

### 5.1 Layers

| Layer | Tool | Owns |
|---|---|---|
| Action tests | Pest, unchanged | Business rules. Already in `tests/Feature/Actions/` |
| Edge tests | Pest, `tests/Feature/Web/<Domain>/<Controller>Test.php`, one file per controller | Who may call it (allow and deny pair per ability, organization isolation, demo mode), how input becomes action arguments (`X::shouldRun()->withArgs(...)`), which props and flash a page gets, validation failures of our own rules, one unmocked happy path |
| Page and component tests | Vitest + Testing Library, `tests/js/` | What the user sees for given props (permission-dependent UI, empty states, statuses), and what the UI does (dependent fields, wizard steps, modals, which request an interaction sends) |
| Pure function tests | Vitest, no DOM | `lib/` (i18n, formatting, helpers) |

The "Where does a test go?" and "What not to test" rules in `CLAUDE.md` keep
applying. Do not test Inertia, React or the kit's pass-through props.

### 5.2 Translating the existing tests

| Livewire test | Becomes |
|---|---|
| `Livewire::test(Index::class)->assertSee('x')` | Edge: `get(route('…'))->assertInertia(fn ($page) => $page->component('…')->where('rows.data.0.name', 'x'))`. React: the page shows the row for those props |
| `->set('search', 'users')->assertDontSee(…)` | Edge: `get(route('…', ['search' => 'users']))` and assert the props |
| `->set('form.x', …)->call('save')->assertHasErrors(…)` | Edge: `post(route('…'), [...])->assertSessionHasErrors('x')` |
| `->call('delete', $id)` | Edge: `delete(route('…', $model))` |
| `->assertForbidden()` | Same, on the HTTP request. Keep the pair named by ability |
| `->assertRedirect(…)` | `assertRedirectToRoute(…)` |
| Toast assertions, `assertSessionHas` | `assertInertiaFlash('toast.type', 'success')` |
| `->assertSet('showModal', true)`, `->assertDispatched('…')` | React test: clicking opens the dialog, confirming sends the request |
| `#[Lazy]` component tests (dashboard cards) | Edge: `->missing('x')->loadDeferredProps(fn ($reload) => $reload->where('x', …))` |
| Polling behaviour | Edge: `->reloadOnly([...])` returns only those props |
| JSON endpoints | Edge: `postJson(…)->assertJsonPath(…)` / `assertJsonValidationErrors` |
| `X::shouldRun()->withArgs(…)` | Unchanged |

Some Livewire tests assert mechanics that stop existing (locked properties,
`ToastMethodExposureTest`, hydration). Those are dropped, each with a line in
the ledger saying why.

### 5.3 Contract fixtures (replaces browser tests)

Nothing would otherwise prove that the props PHP sends are the props React
expects. So:

- The unmocked happy-path edge test of every page also exports the page's real
  props, through one Pest helper, to a generated fixture file. A page can export
  several named variants (with data, empty, read-only actor).
- The React test of that page renders from those fixtures instead of hand-made
  props, overriding single fields where a case needs it.
- The fixture is type-checked against the page's `Props` type by `tsc`. Emit it
  in a form where literal unions and excess properties are checked (a generated
  `.ts` module using `satisfies Props` does this; a bare JSON import widens
  strings and does not).
- Fixtures are generated, not committed (like Wayfinder output): `make fixtures`
  runs the exporting tests, and `make test-js` depends on it.

A prop renamed, removed or retyped in PHP then fails `tsc` or the page test.

### 5.4 Parity ledger

Create `docs/development/inertia-migration-ledger.md` in phase 0 and delete it
in the last phase. It holds:

- One row per test file that uses the Livewire harness today (39 files, listed
  with their test counts at the time the phase starts), with where its tests
  went: edge test file, React test file, or dropped.
- Every dropped test by name, with the reason.
- The re-ports done after merging `main` (section 7, "Keeping up with main").

A domain is not done until its rows are filled.

### 5.5 Coverage, CI and hooks

- PHP coverage keeps its current gates (Codecov project `auto` with 1%
  threshold, patch 90%). `app/Livewire` is heavily covered today, so the
  controllers, requests and resources that replace it must be too.
- Vitest reports lcov for `resources/js` (generated Wayfinder directories
  excluded). Upload it in the same `coverage-reports` artifact, with separate
  Codecov flags for PHP and JS. Add `resources/js` to `sonar.sources` and set
  `sonar.javascript.lcov.reportPaths`. Set a Vitest threshold from the first
  domain's result and only ever raise it; aim for the same 90% as the PHP patch
  gate.
- CI gets a front-end job: ESLint, Prettier check, `tsc`, Vitest with coverage,
  and `npm run build`. It needs the Wayfinder output and the fixtures, both
  produced by PHP: generate them in the existing PHP job and pass them as an
  artifact, or give the front-end job PHP. Check first whether the
  `davidcrty/databasement-php` image has Node.
- PHP tests keep `withoutVite()`: no build is needed to run them.
- `make test-tia` stays opt-in and stays a hint only.

### 5.6 Architecture tests

Extend `tests/Unit/ArchitectureTest.php` on the integration branch:

- Web controllers expose only resource methods or `__invoke`, and do not use
  `abort*`, `validator`, `Validator` or `ValidationException`.
- Web form requests match `(List|Show|Create|Update|Delete)…Request`.
- `App\Actions` must not use `Inertia` (add it to the existing edge list).
- Scope the controller rules to `App\Http\Controllers\Web` unless the API
  controllers already satisfy them.
- In the last phase, replace "only edges depend on Livewire" with "nothing
  depends on Livewire or Mary".

## 6. Traps

Each of these would cost real time or cause a regression if discovered late.

1. **Translations can be silently deleted.** `make update-translation` rewrites
   `lang/en.json` from the strings it finds and then prunes every locale. Today
   the exporter scans only `*.php`. Before deleting any Blade view, add `*.ts`
   and `*.tsx` to `config/laravel-translatable-string-exporter.php` and prove,
   with a test, that it extracts `__()` and `trans_choice()` from TSX, including
   keys containing `'` and `)`. Keep every key's text byte-for-byte when moving
   it to React, and run `make check-translation` in every domain PR: a key that
   disappears means paid re-translation and lost review. The "HTML encoding"
   rules for translation values stay valid for mail and remaining Blade.
2. **The Docker image builds assets without PHP.** The `frontend-build` stage is
   `node:22-slim` and runs `npm run build`; the Wayfinder plugin would call
   `php artisan` there and fail. Generate the Wayfinder files in the
   `backend-build` stage and make the Vite build skip generation when they
   exist. Verify by building the image in phase 0, not at the end.
3. **Page tests must not live under `resources/js/pages`.** The page resolver
   globs that directory, so a colocated test file would be bundled as a page.
   Tests live in `tests/js`.
4. **Server-held state is gone.** Livewire kept ids in `#[Locked]` properties
   between requests. Every new endpoint receives its target from the URL and
   must authorize it and resolve it inside the current organization. Port the
   organization isolation tests (`CrossOrganizationIsolationTest`,
   `Snapshot/CrossOrganizationTest`, the `foreign*` helpers) first in each
   domain, and confirm route model binding runs after `SetCurrentOrganization`
   and `ScopeBouncer`.
5. **Two kinds of validation failure.** A page form posts through Inertia and
   fails with a redirect and session errors. A `useHttp` JSON endpoint fails
   with a 422 body. Tests and components differ accordingly.
6. **Polls run the whole route.** A partial reload still goes through the
   page's middleware, form request and controller; only closures are skipped.
   A prop computed eagerly is recomputed on every 5-second sidebar poll.
7. **jsdom is not a browser.** It applies no CSS and may not implement
   `dialog.showModal()`; stub what is missing once, in the Vitest setup file.
   Assert on roles and text, never on computed styles.
8. **`JsonResource` wrapping is global state** (4.2).
9. **Secrets and history** (4.2).
10. **Non-Inertia destinations need plain links**: API docs (Scramble), Adminer,
    snapshot downloads, OAuth redirects, external links. `<Link>` is only for
    Inertia pages.
11. **`CLAUDE.md` is long and Livewire-specific.** Later sessions follow it
    literally. Add the new conventions in phase 0 and correct each Livewire
    statement as its subject is ported, rather than leaving it all for the end.

## 7. Order of work

### Branch workflow

- Branch `inertia` from `main`. Commit this document there first. Each phase is
  one PR into `inertia`, titled `chore(inertia): …` so none of them can produce
  a changelog entry.
- `inertia` is always runnable and green. Until the last phase both stacks
  coexist on the branch: ported pages render through Inertia, the others still
  through Livewire and the Blade layout. Crossing between them is a full page
  load: the React sidebar uses plain anchors for routes not yet ported, and the
  Blade sidebar drops `wire:navigate` on ported ones. That flag is the only
  coexistence code, and the last phase deletes it. This costs little and buys a
  side-by-side comparison with the old page and a green suite at every step.
- A domain PR deletes the Livewire classes, Blade views and Livewire tests of
  that domain in the same PR that adds the replacement.

**Keeping up with `main`.** Merge `origin/main` into `inertia` at the start of
every phase (merge, not rebase: the branch is shared). For a domain not yet
ported the merge is clean. For a ported domain, a change on `main` to its
Livewire class, view or test shows up as a modify/delete conflict: that is the
signal to re-port it. Read the commits
(`git log inertia..origin/main -- app/Livewire resources/views tests`), apply
the equivalent change to the controller, page and tests, and note it in the
ledger. To keep this small, the phases below go from the quietest areas to the
most active ones, and UI work on `main` is best kept to fixes while the branch
is open.

**The switch.** The last PR is `inertia` into `main`. It is not breaking for
agents or the API. Its title is what the changelog will show, so choose it then
(`refactor:` or `feat:`), and prefer a new minor version for the release.

### Phases

Sizes are relative. One session per phase unless noted.

| # | Phase | Size | Contents |
|---|---|---|---|
| 0 | Foundations | L | See 7.0 |
| 1 | Volumes (pattern setter) | M | Index (search, sort, pagination, usage column, delete with "keep files"), create and edit with the seven connector sub-forms, connection test. **Stop for maintainer review at the end of this phase** |
| 2 | Settings and auth | M | Profile, password, preferences (theme, locale), two-factor with recovery codes and password confirmation, account deletion; the eight Fortify pages, invitation acceptance, OAuth buttons, `auth-layout` |
| 3 | API tokens, agents, users | M | Token list and one-time reveal; agents index, create, edit, token modal, status and version indicators; users index, create, edit, role cards, ability toggles, invitation link |
| 4 | Jobs | L (may take two sessions) | Shared job widgets (status indicator and cell, logs modal, cancel button); scheduled restores and their modal; restores index and the restore wizard; snapshots index (polling, comments, locks, download, delete) |
| 5 | Dashboard | M | Deferred stat cards, charts, job status grid, latest jobs with filter, polling |
| 6 | Configuration | L | Tabs layout; application, backup (settings and schedules), notification (channels, channel form, test send), authentication, roles, organizations (CRUD, merge, cross-organization servers modal) |
| 7 | Database servers | L (two sessions) | Index (filters, backup now, backup-databases modal, Adminer modal, restore entry), show (deferred connection status, latest jobs), then create and edit |
| 8 | Removal and switch | M | See 7.8 |

### 7.0 Foundations

No user-visible page changes except the pilot.

- Dependencies, Vite, TypeScript, ESLint and Prettier, Vitest and its setup
  file, Makefile targets, husky hook, CI job, coverage wiring, Docker build
  (trap 2), Wayfinder generation on host and in CI (4.5).
- `config/inertia.php`, root template, `HandleInertiaRequests` with the shared
  props, flash toasts, error pages, history encryption.
- `lib/i18n.ts`, the exporter change and its test (trap 1).
- The props mechanism decision (4.2), the fixture exporter and `make fixtures`
  (5.3), the architecture tests (5.6), the ledger file (5.4).
- The shell: `AppLayout` with sidebar, mobile drawer, organization switcher,
  polled badges, user menu, demo banner, footer and version status; the kit
  components the shell needs.
- **Pilot page: Changelog.** It is static, so it proves the whole chain
  (route, controller, page, layout, translations, edge test, fixture, React
  test, build, image) with almost no domain logic.
- A "Frontend (Inertia + React)" section in `CLAUDE.md` and a project skill in
  `.ai/skills/` that will replace `mary-ui`: where things live, the rules of
  4.6, the testing rules of section 5.

### 7.1 Volumes sets the patterns

Phase 1 is where the reusable pieces are designed: `DataTable`,
`useIndexFilters`, the confirmation modal, the form field components and error
display, the type-dependent sub-form approach, a `useHttp` "test" action, the
`can` props, and one complete example of each test kind. Take the time to get
their APIs right, then document them in the skill. After this phase the
maintainer reviews the patterns; later phases copy them, and changing them
later means touching every ported domain.

### 7.7 Database server form

Do it last, when the kit is mature. Split it by section (connection, SSH
tunnel, backups list, notifications, agent), each a component with its own
tests, sharing one `useForm`. Type-specific connection fields follow the
pattern the volume connectors set. The per-type knowledge that
`ConnectionRules` holds (rules, test rules, defaults, extra config) stays in PHP
and reaches the form as props. Update `docs/development/extending.md` so adding
a database type lists the new files.

### 7.8 Removal and switch

- Delete `app/Livewire`, `resources/views/livewire`, `resources/views/components`,
  the Blade layouts, `resources/js/app.js`, `tests/Feature/Livewire`,
  `App\Traits\Toast`, `SurfacesValidationErrors`, `BlocksDemoWrites`, the
  coexistence flag, and the packages and config listed in 4.1.
- Clean `resources/css/app.css` (the Mary and Livewire `@source` lines and
  overrides), `sonar-project.properties` (the Livewire S116 exclusion),
  `boost.json` (drop `livewire-development` and `mary-ui`),
  `lang/persistent-strings.json`.
- Rewrite the Livewire and Mary parts of `CLAUDE.md`, `docs/development/extending.md`,
  `docs/docs/contributing/development.md` and the README stack description.
- Verify: `grep -ri livewire` and `grep -ri mary` find nothing outside the
  changelog; `make check-translation` is clean; the full PHP and JS suites,
  PHPStan and the image build pass; coverage is not below `main`; the ledger has
  no open row. Then delete the ledger and this document, or mark it done.

### Definition of done for a domain PR

- Every page of the domain is served by Inertia, at the same URLs and route
  names, and the Livewire version is deleted.
- Compared side by side with the Livewire page before deleting it: light and
  dark theme, a narrow viewport, and one non-English locale.
- Edge tests: an allow and a deny pair per guarded ability, organization
  isolation, demo mode where relevant, action arguments, props, flash.
- React tests render from fixtures and cover the permission-dependent UI, the
  empty and error states, and each interaction.
- Ledger rows filled; `make check-translation` shows no lost key.
- `make pre-commit` passes; coverage did not drop.
- Nothing was copied that could have been reused (4.6).

## 8. What is taken from the reference repo

Adopted: CRUD-only noun controllers enforced by an architecture test; one form
request per endpoint with typed accessors; reads in `App\Queries`; pages named
after controller methods with `ensure_pages_exist`; one controller test file per
controller using `assertInertia`, `assertInertiaFlash`, `loadDeferredProps` and
`reloadOnly`; toasts through `Inertia::flash` and a single listener; Wayfinder
with gitignored output and `<Form {...Controller.method.form()}>`; persistent
per-page layouts; hand-written types with `InertiaConfig` augmentation for
shared props and flash; closures for every expensive prop; partial reloads for
polling; no browser tests.

Not adopted, and why:

- No policies or gates: this app's authorization is built on policies and
  Bouncer and is documented and tested as such.
- Actions limited to `Create`/`Update`/`Delete`: the existing verb list stays.
- DOM-less React tests: replaced by Testing Library (section 2).
- shadcn and Radix: the UI stays daisyUI.
- Vite+, oxlint, Bun, TypeScript 7, the React Compiler: toolchain choices that
  are not needed here. The React Compiler may be revisited after the switch.
- SSR, realtime `Inertia::live` props, optimistic updates everywhere, prefetch
  on every link: tuned for a public feed, not for an admin tool.
- 100% line and type coverage gates, PHPStan max: worthwhile, but a separate
  piece of work from this migration.
