---
name: inertia-frontend
description: >-
  This repo's Inertia 3 + React 19 + TypeScript web UI (daisyUI 5 / Tailwind 4). Use
  whenever writing or changing a page, a web controller, a web form request or a Web resource,
  anything under resources/js, or a test under tests/Feature/Web or tests/js. Covers where things
  live, the kit components, the hooks (useIndexFilters, useJsonAction), forms and validation
  feedback, permissions as props, toasts, translations, fixtures and the testing rules, and the
  checklist for adding a page.
---

# Inertia + React in Databasement

The Volumes domain is the complete, small reference: copy it before inventing anything.

| Piece | Reference |
|---|---|
| Index page (search, sort, pagination, delete with confirmation) | `pages/volume/index.tsx`, `VolumeController@index`, `ListVolumesRequest` |
| Create and edit form, type-dependent sub-forms, JSON "test" action | `components/volume/volume-form.tsx`, `components/volume/connectors/*` |
| Index page with select filters, polling, bulk selection, inline edit | `pages/snapshot/index.tsx` (`FilteredIndexHeader`, `usePoll`, `DataTable` `selection`) |
| Long form split by section (one `useForm`, `update(patch)` per section), debounced JSON preview | `components/database-server/server-form.tsx`, `dump-config.tsx` |
| Self-contained modal reading JSON endpoints | `components/job-logs-modal.tsx`, `components/restore/restore-wizard.tsx` |
| Deferred cards, charts, polling a subset of props | `pages/dashboard/index.tsx`, `DashboardController@index` |
| Edge tests | `tests/Feature/Web/Volume/*` |
| Page tests | `tests/js/pages/volume/*` |

## Where things live

```
app/Http/Controllers/Web/<Domain>/<Noun>Controller.php   resource methods or __invoke only
app/Http/Requests/Web/<Domain>/(List|Show|Create|Update|Delete)<Noun>Request.php
app/Http/Resources/Web/<Domain>/*Resource.php            extend WebResource (never the API resources)
resources/js/pages/<domain>/<method>.tsx                  one per controller read method
resources/js/components/ui/                               the kit (daisyUI classes, no domain knowledge)
resources/js/components/<domain>/                         domain components used by one domain's pages
resources/js/components/*.tsx                             app components shared by 2+ domains
resources/js/hooks/, resources/js/lib/, resources/js/types/
tests/Feature/Web/<Domain>/<Controller>Test.php           edge tests, one file per controller
tests/js/pages/<domain>/*.test.tsx                        page tests (never under resources/js/pages)
```

Only page components go under `resources/js/pages`: the page resolver globs that directory.

## Backend edge

- **Controller**: resolve the form request, call one action or query, return a response. Reads
  `Inertia::render('<domain>/<method>', [...])`; mutations `X::run(...)`, `Toast::success(__('…'))`
  (`App\Http\Toast`), then `to_route(...)` or `back()`. No `abort`, no validation, no query building:
  `tests/Unit/ArchitectureTest.php` enforces it.
- **Non-CRUD verbs are noun controllers**: test a connection = `VolumeConnectionTestController@store`.
- **Form requests**: `authorize()` delegates to the policy (`$this->user()->can('update', $this->volume())`);
  `rules()` covers every input; typed accessors interpret it (`$request->name()`, `$request->config()`).
  The create and edit pages share `Show<Noun>FormRequest`. Index pages `use ListsRecords`
  (search, `sort` allow-list, `direction`, `page`; add filters through `filterValues()`).
- **Props**: shaped by `App\Http\Resources\Web\*` classes extending `WebResource` (no `data`
  wrapper). Paginated: `XResource::collection($paginator->withQueryString())` gives `{data, links,
  meta}`; a plain list: `XResource::list($items)`. Every prop that costs a query is a closure.
- **Permissions are booleans computed on the server**: page `can` (`can.create`) and per row
  `can` (`can.update`, `can.delete`). The client never derives a permission. Every mutation
  re-authorizes in its request. Shared navigation permissions live under `auth.can`, so a page's
  `can` never shadows them.
- **Display strings come from PHP** (`Formatters::humanDate`, `humanFileSize`,
  `diffForHumans()`), so dates and sizes have one implementation.
- **Secrets never go in props.** Edit forms blank them (`maskSensitiveFields`); a blank value keeps
  the stored one. Values shown once travel as flash data, or are fetched from a JSON endpoint into
  component state (the 2FA setup key and recovery codes: `pages/settings/two-factor.tsx`).
- **Fortify** renders the auth pages (`FortifyServiceProvider::configureViews()`) and owns the auth,
  profile, password and 2FA endpoints: post to them (`@/routes/login`, `@/routes/user-password`, ...)
  rather than writing a controller. Guest pages use `layouts/auth-layout.tsx`.
- **Demo mode**: put `->middleware('demo.readonly')` (`BlockDemoWrites`) on store/update routes the
  demo user may open but not save.
- **JSON endpoints** (a widget that needs server data without navigating): a session route
  returning `response()->json(...)`, same controller and request rules. Validation fails with 422.
- **Routes**: keep the existing URL and name; new mutations are `resource.method`
  (`volumes.store`). An explicit `use` per controller in `routes/web.php`.
- **Organization isolation**: route model binding runs after `SetCurrentOrganization`, so a foreign
  `{volume}` is a 404. An id in the body (`volume_id`) is resolved with `Model::findOrFail()` inside
  the request (the global scope applies). Test both.

## Front end

- **Pages** export `interface Props` (the fixture is checked against it) and set
  `Page.layout = AppLayout`. Title with `<Head title={__('…')} />`. A nested persistent layout is a
  layout resolver returning `[AppLayout, [InnerLayout, layoutProps]]`, which may read the page props:
  `Page.layout = configurationLayout<Props>(({ can }) => subtitle)` (`layouts/configuration-layout.tsx`).
- **Kit** (`components/ui`): `Button` (`href` = Inertia `<Link>`; `external`/`newTab` = plain `<a>`),
  `Input`, `PasswordInput`, `Select` (`options: {value, label}[]`, `placeholder`, `append` joined buttons), `Choices` (searchable multiple select), `Textarea`,
  `Checkbox`, `Toggle`, `Field`, `Card` (every card, `shadow` on pages), `Header`, `Alert`, `Badge` (every badge, one size:
  a solid colour for a status or meaning, `badge-ghost` for neutral metadata; never pass a size),
  `EmptyState` (`title`, optional `icon`, `description`, `action`; `DataTable`'s `empty` uses it), `Modal` (native `<dialog>`),
  `ConfirmModal`, `DataTable` (typed `Column<T>[]` with `render`), `Pagination`, `Popover` (details on hover,
  keyboard focus or a tap; `onClick` replaces the tap's pinning), `Tooltip` (`tip`; `Button`'s `tooltip` prop uses it), `Tabs` (`tabs: {value, label, icon, content}[]`), `Collapse` (`<details>`, opened by
  `surfaceValidationErrors`, `onToggle`), `Menu*`, `Dropdown` (a row's actions menu: icon button + `MenuItem`s, portalled so a
  table does not clip it), `Choices` (searchable multiple choice, `append` for joined buttons), `Toaster`/`showToast`, `SvgIcon` / `svgIcon(raw)` (a raw SVG as an `IconComponent`), `Spinner`.
  Floating panels (`Popover`, `Tooltip`) render in `<body>` or the open dialog and are placed by
  `useFloating` / `placeFloating()` (`lib/floating.ts`): never a CSS `tooltip` / `data-tip`. Build a kit component when a page needs it,
  from daisyUI's own classes and markup (https://daisyui.com/components/), typed and accessible.
- **App components**: `IndexHeader`, `DeleteConfirmationModal`, `RadioCard(Group)`,
  `ConnectionTest`, `CopyButton` (icon-only, for a value shown next to it), `CopyInput` (read-only value with the copy
  button inside, `multiline` for commands; both confirm in place with "Copied", never a toast), `VolumeTypeBadge`, `AbilityBadges` / `AbilityToggles` (fed by
  `AbilityResource::badges()` / `::groups()`), `AgentStatusIndicator`, `UserStatusBadge`,
  `InputOtp` (one box per digit, paste fills all), `AuthHeading`, `CardHeading` (card title, docs link,
  actions), `JobStatusIndicator`, `DatabaseTypeIcon`, `useCronDescription` (a cron expression in words
  while typed), … Look in `resources/js/components` before writing one.
- **Icons**: `@heroicons/react/24/outline` (the default) or `/24/solid`, imported per icon and
  passed by reference (`icon={TrashIcon}`). No name-to-icon registry. Brand/devicon SVGs:
  `import svg from '../../svg/devicons/x.svg?raw'` + `<SvgIcon svg={svg} />`, or
  `const XIcon = svgIcon(svg)` at module scope to pass it as `icon=`.
- **Debounce and partial reloads**: `useDebouncedEffect(fn, deps, { skipMount })` (300 ms) for anything
  that waits for typing to stop; `usePartialQuery(only)` for a filter or search that reloads some
  props of the current page (`useIndexFilters` uses both).
- **Index pages**: `useIndexFilters(filters, ['rows-prop'])` gives `values`, `set`, `sort`,
  `toggleSort`, `clear`; feed `DataTable` with `sort`/`onSort` and `only`. Several select filters:
  `FilteredIndexHeader` (inline from `lg`, folded behind "Filters" on a phone). `DataTable` also takes
  `rowClassName`, `selection` (row checkboxes), `tableClassName` and per column `cellClassName` (responsive hiding); `Pagination` takes `onPage` for a list read as JSON.
- **Polling**: `usePoll(ms, { only: ['rows-prop'] })`; stop it (`stop()`/`start()`) while the user edits
  in place. The edge test asserts `reloadOnly([...])`, and every other prop of the page is a closure.
- **Deferred cards** (expensive props off the first paint): the controller wraps
  them in `Inertia::defer(fn () => …, 'group')` (one group per row of cards that load together),
  the page types them optional (`snapshots?: SnapshotStats`) and renders each in
  `<Deferred data="snapshots" fallback={<LazyPlaceholder type="stats" />}>{props.snapshots && …}</Deferred>`
  (`stats`, `chart` or `list` skeleton). A poll or filter names deferred props in `only` to read them again.
- **Charts**: `<Chart type data options label tooltipValues? />` (`components/chart.tsx`, chart.js). A
  dataset colour may be a daisyUI variable (`'--color-success'`), resolved from the theme and redrawn
  when `data-theme` changes. Byte sizes are formatted by PHP and passed as `tooltipValues`. Page tests
  `vi.mock('chart.js/auto', …)` (jsdom has no canvas) and find the chart by `role="img"` and its label.
- **Job widgets** (`components/`): `JobStatusIndicator` / `JobStatusCell` (`DisplayStatus`),
  `ViewLogsButton` + `JobLogsModal jobId onClose` (reads `backup-jobs/{id}`, refreshes while in
  progress), `CancelJobButton jobId restoreTarget` (confirm, then `backup-jobs/{id}/cancellation`).
  Rows carry `job: { id, status, runningFor, duration, can.cancel }` (`JobStatusResource`).
  `jobStatusLabel(status)` names a status, `JOB_STATUS_COLORS[status]` gives its badge, fill and chart colour. `LatestJobs jobs status statusOptions onStatusChange onViewLogs serverId?`
  is the "Latest Jobs" card (`LatestJobResource` rows; the host page owns the `JobLogsModal` and shows a
  `LazyPlaceholder` while the deferred `jobs` prop loads; pass `serverId` on a server's page).
- **Per-row deferred data** (a slow check per row, like the servers list's connection dots): a small component that
  reads its row's JSON endpoint on mount (`ServerConnectionStatus`), so the rows load side by side and again after a
  filter change. A single record's page uses `Inertia::defer` instead.
- **Restore wizard**: `<RestoreWizard request={…} onClose />` with `{ mode: 'server', targetServerId }`,
  `{ mode: 'snapshot', snapshotId }` or `{ mode: 'new', rerun? }`. It reads `restorable-snapshots`,
  `restore-targets/{server}` and `restore-ownership-statements`, and posts `restores.store`, whose
  `back()` reloads the host page. `RestoreDestination` is the destination step it shares with the
  scheduled restore form. `RestoreIcon` is the Bootstrap SVG as an `IconComponent` (`svgIcon`).
- **Database type logos**: `DatabaseTypeIcon type` (`DatabaseTypeValue`), or `DATABASE_TYPE_ICONS[type]` as an `icon=`.
- **Notification channel types**: `NotificationChannelTypeIcon type` (`NotificationChannelTypeValue`).
- **Forms**: `useForm` + `form.submit(wayfinderRoute(), { onError: surfaceValidationErrors })` for
  forms with nested or dynamic state; Inertia `<Form>` is fine for flat ones. Errors are
  `form.errors['config.bucket']`. Inputs get `error` and set `aria-invalid`.
- **A dialog that loads a list of its own page** (search, paging): an `Inertia::optional()` prop,
  loaded by a partial `router.get(path, query, { only: ['servers'], preserveState: true })` when
  the dialog opens; `DataTable` pages it with `only` (`components/configuration/cross-organization-servers-modal.tsx`).
- **JSON calls**: `useJsonAction(Controller.store())` → `run(payload, { onSuccess, onError })`; for a
  per-row endpoint, `useJsonAction()` and `run(payload, { route: show(row.id) })`. A GET sends the
  payload as the query string. `run` rejects on a non-422 error: `.catch()` it. Guard against a stale
  answer (a counter, or key the component by the record) when calls can overlap.
- **Values shown once** (new token, invitation link): the controller `Inertia::flash('apiToken', …)`
  (the key typed in `types/inertia.d.ts`), the page `const [value, dismiss] = useFlashedValue('apiToken')`
  and a modal open while `value !== null`. It survives the sidebar poll; tests pass `flash` to `renderPage`.
- **Confirmations**: local state (`const [deleting, setDeleting] = useState<Row | null>(null)`) and
  `ConfirmModal` / `DeleteConfirmationModal`; the visit uses the Wayfinder route of that row.
- **Routes**: Wayfinder only (`import { edit } from '@/routes/volumes'`, `edit.url(id)`;
  `import { store } from '@/actions/App/Http/Controllers/Web/…'`), never a string URL.
  `make wayfinder` regenerates them (gitignored).
- **Non-Inertia destinations** (snapshot downloads, Adminer, API docs, OAuth redirects, external sites)
  are plain links: `Button` with `external` or `newTab`, never `<Link>`.

## Translations

- `__('Exact English text', { name })` and `trans_choice('one|many', count)` from `@/lib/i18n`,
  same semantics as Laravel. Keep every key **byte for byte** when moving it from Blade.
- **The key must be a literal at the call site** (the exporter scans TSX). Never `__(variable)`,
  and never call `__()` at module scope (translations load after modules): build option lists inside
  a function or component.
- Run `make check-translation` after deleting Blade: `git diff HEAD -- lang/en.json | grep '^-  '` must be
  empty (a removed key is a lost translation).

## Tests

- **Edge test** (`tests/Feature/Web/<Domain>/<Controller>Test.php`): allow and deny pair per
  ability (actors `withAbilities([...])` / `withAllAbilitiesExcept(...)`), organization isolation,
  demo mode, `X::shouldRun()->withArgs(...)`, props with `assertInertia`, flash with
  `assertInertiaFlash('toast.type', 'success')`, `assertSessionHasErrors` for page forms and
  `assertJsonValidationErrors` for JSON endpoints, `reloadOnly` / `loadDeferredProps`.
- **Fixtures**: the unmocked happy path of each page calls `exportPageFixture($response, 'variant')`
  (`withDeferred: true` loads the page's deferred props into the fixture).
  `make fixtures` writes `tests/js/fixtures/<component>/<variant>.ts` (`satisfies Props`), so `tsc`
  fails when PHP and TypeScript disagree.
- **Page test** (`tests/js/pages/...`): `renderPage(Page, { props, shared, url })` from
  `@tests/render-page` renders the page in its layout from a fixture, and returns `user` and the
  `visit` spy (`router.visit`). Assert by role and label. JSON calls: `fakeHttp()` /
  `sentJson()` from `@tests/fake-http`. jsdom has no CSS: assert roles, text, attributes.
- `make lint-js types-js test-js` (also in `make pre-commit` and the hook).

## Adding a page (checklist)

1. A noun controller with resource methods, one form request per endpoint, Web resources for the props.
2. The route keeps the `resource.method` naming; `make wayfinder`.
3. The page in `resources/js/pages/<domain>/<method>.tsx` exporting `Props`; reuse the kit, extract on
   the second use.
4. The edge test (with `exportPageFixture` on the happy path) and the React test from the fixture.
5. `make check-translation`: new keys are expected, a removed one is a lost translation. Run
   `make update-translation` for the new ones.
6. Look at the page in a browser (light and dark, narrow viewport, French).
