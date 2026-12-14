# Extending Databasement

Step-by-step playbooks for the rare, cross-cutting tasks of adding a new **database type**, **volume (storage) type**, or **notification channel**. These live here (rather than in `CLAUDE.md`) because they are only relevant when doing that specific task. When you start one of these tasks, read the matching section in full before editing.

For adding a new **locale**, see the Localization section in `CLAUDE.md` — that guidance (technical terms, HTML-encoding artifacts, typographic apostrophes) is relevant to any translation work, so it stays inline.

---

## Adding a New Database Type

All database types implement `DatabaseInterface` and are resolved via `DatabaseProvider`. The provider centralizes type dispatch, so `BackupTask`, `RestoreTask`, and connection testing require no changes.

### Files to Update

**Core:**
- `app/Enums/DatabaseType.php` - Add enum case, label, default port, `dumpExtension()`, DSN format in `buildDsn()`
- `app/Services/Backup/Databases/{Type}Database.php` - Create handler implementing `DatabaseInterface` (`setConfig`, `dump`, `restore`, `prepareForRestore`, `listDatabases`, `testConnection`)
- `app/Services/Backup/Databases/DatabaseProvider.php` - Add case to `make()` and config handling in `makeForServer()`
- `app/Services/Backup/BackupJobFactory.php` - Add snapshot creation logic if different from default (e.g., instance-level types like Redis/SQLite)
- `app/Support/DatabaseConnection/ConnectionRules.php` - Wire the enum case in `for()`: reuse `ClientServerConnectionRules` for host/port/credential types, or add a `{Type}ConnectionRules` subclass. A subclass owns the type's knowledge, read from a plain `ConnectionInput`: validation `rules()` (the web form and the REST API `SaveDatabaseServerRequest` both use them, so the type's own fields such as `ssl_enabled` belong here), `testConnectionRules()`, the `extraConfig()` of a connection test, `dumpPreviewConfig()` (plus `probesServerVersion()` when the preview depends on the server version), the field `defaults()` the form fills in and `optionalCredentials()`. These reach the form through `App\Http\Resources\Web\DatabaseServer\DatabaseTypeResource`, so the React form never restates them.
- `app/Enums/DatabaseType.php` - Besides the case, `identifiesDatabasesByPath()`, `discoversDatabases()` and `supportsExcludedTables()` decide which backup configuration fields the form shows and validates (`app/Http/Requests/Web/DatabaseServer/Concerns/ValidatesBackupConfigurations.php`)

**UI:**
- `resources/js/components/database-server/connections/{type}.tsx` - The type's connection fields, a component taking `ConnectionProps`. Start from `<ClientServerConnection {...props} />` (host, port, credentials) and add the type's own fields, or map the type straight to `ClientServerConnection` when it needs nothing more
- `resources/js/components/database-server/connections/index.ts` - Add the component to `CONNECTIONS`, and `resources/js/components/database-type-icon.tsx` - add the type to `DatabaseTypeValue` and its logo. TypeScript fails until both maps have the new type; `tests/Feature/Support/ConnectionRulesTest.php` checks the `CONNECTIONS` entry
- `resources/js/components/database-server/dump-config.tsx` - Only when the type has dump options of its own (as PostgreSQL's format)
- `resources/js/components/restore/*` - If restore behavior differs (the wizard and its destination step)

**Infrastructure:**
- `docker/php/Dockerfile` - Add extensions and CLI tools
- `docker-compose.yml` - Add test database service
- `.github/workflows/tests.yml` - Add CI service + system dependencies
- `config/testing.php` - Add test database config with defaults

**Tests & Fixtures:**
- `database/factories/DatabaseServerFactory.php` - Add factory state
- `database/seeders/DatabaseSeeder.php` - Add seeder entry
- `tests/Feature/Services/Backup/Databases/{Type}DatabaseTest.php` - Handler unit tests
- `tests/Integration/BackupRestoreTest.php` - Add to test dataset
- `tests/Support/IntegrationTestHelpers.php` - Add config and helpers
- `tests/Integration/fixtures/{type}-init.*` - Test fixture
- `tests/Pest.php` - Update global datasets

### Architecture Notes

- Types without PDO support (e.g., Redis) must throw in `buildDsn()`/`createPdo()` and handle connection testing via CLI in their `testConnection()` method
- Types that backup the whole instance (e.g., Redis, SQLite) should short-circuit in `BackupJobFactory::createSnapshots()` to create a single snapshot

---

## Adding a New Volume Type

The volume system uses dynamic class resolution based on the type value. Use existing implementations (e.g., `S3Config`/`Awss3Filesystem`, `SftpConfig`/`SftpFilesystem`) as templates. The `azure` type (Azure Blob Storage) is the newest end-to-end example touching every file below.

### Files to Update

**Core:**
- `app/Enums/VolumeType.php` - Add enum case, update `label()`, `description()`, `docsAnchor()`, `sensitiveFields()`, and the `configSummary()` match. Add a `credentialFields()` arm only for a non-sensitive credential (like S3's `access_key_id`): sensitive fields are included by its default arm. These `match ($this)` expressions have no `default` arm, so a missing case raises an `UnhandledMatchError` at runtime (and PHPStan flags it) — a useful checklist.
- `app/Support/VolumeConnectors/{Type}Config.php` - Create class extending `BaseConfig`, which has two static methods to implement: `defaultConfig()` (the initial config array, sent to the form as the type's defaults) and `rules(string $prefix)` (validation, keyed `{$prefix}.{field}`, using `required_if:type,{value}` for required fields). The web form requests and the REST API both validate through `VolumeType::configRules()`, which nests them under `config`.
- `resources/js/components/volume/connectors/{type}.tsx` - The type's fields, a component taking `ConnectorProps`. Bind inputs with `textField(props, 'field')` / `checkboxField(props, 'field')` (pass `{ credential: true }` for a field in `credentialFields()`, so it stays editable on a locked volume), and use `<PasswordInput>` with `placeholder={props.editing ? __('Leave blank to keep current') : ''}` for sensitive fields.
- `resources/js/components/volume/volume-form.tsx` - Add the component to `CONNECTORS`, and `resources/js/components/volume-type-icon.tsx` - add the type to `VolumeTypeValue` and `VOLUME_TYPE_ICONS`. TypeScript fails until both maps have the new type.
- `app/Services/Backup/Filesystems/{Type}Filesystem.php` - Create class implementing `FilesystemInterface` (`handles(?string $type)` + `get(array $config)` returning a Flysystem `Filesystem`). Support both `root` (config/backup.php) and `prefix` (Volume DB) keys for the path prefix.
- `app/Providers/AppServiceProvider.php` - Register the filesystem via `$provider->add(new {Type}Filesystem)` in the `FilesystemProvider` singleton.

**Download flow** (only if the type needs special handling):
- `app/Http/Controllers/Web/SnapshotDownloadController.php` - Remote types stream through the `default` arm (Flysystem `readStream`) with no change. Only add a `match` arm for a type that downloads differently (e.g. S3 redirects to a presigned URL). Azure uses the default streaming arm.

**Tests & i18n:**
- `database/factories/VolumeFactory.php` - Add a factory state method for the new type.
- `tests/Feature/Web/Volume/VolumeControllerTest.php` - Add an entry to the `volume types` dataset (create/edit coverage).
- `tests/Feature/Services/VolumeConnectionTesterTest.php` - Add to the `remote volume types` dataset for remote types (the filesystem is mocked, so no live connection).
- `lang/*.json` - Run `make update-translation` to pick up every new `__()` string in the connector component (see the Localization section in `CLAUDE.md`). Enum `label()` values are intentionally **not** translated.

**Optional:**
- `composer.json` - Add the Flysystem adapter package if needed (`docker compose exec --user application -T app composer require league/flysystem-{adapter}`).
- `docker/php/Dockerfile` - Add PHP extensions if the adapter needs them.

### Architecture Notes

- **Dynamic Resolution**: `configClass()` resolves `{Type}Config` from the enum value via `ucfirst()` — no explicit class mappings needed on the PHP side.
- **Sensitive Fields**: Fields in `sensitiveFields()` are automatically encrypted in the database, masked before browser serialization, and made optional on edit (blank = keep existing). Azure's `account_key` is an example.
- **Connection Testing**: Works automatically via `FilesystemProvider`/`VolumeConnectionTester` (writes, reads back, deletes a temp file) once the filesystem implements `FilesystemInterface`.
- **BaseConfig**: A minimal abstract declaring only `defaultConfig()` and `rules()`. Rendering lives in the React connector component; the form keeps one config per type while the user switches and sends only the chosen one.

---

## Adding a New Notification Channel

The notification system uses a delegation pattern: concrete notifications extend `BaseFailedNotification` or `BaseSuccessNotification` and inherit all channel support via the `HasChannelRouting` trait. A single `NotificationMessage` (driven by a `NotificationType` enum) renders every channel for both success and failure. Adding a new channel requires no changes to concrete notification classes.

Channels are installation-wide `NotificationChannel` records whose `type` is a `NotificationChannelType` case and whose `config` is a JSON array (sensitive keys encrypted). A server notifies either all channels or the ones it selects. `NotificationService::sendToChannel()` decrypts the config and sends to a `ChannelNotifiable` carrying `routes: [routeKey() => routeValue()]` and the decrypted `channelConfig`. The type is a plain string column, so a new type needs no migration.

### Files to Update

**Core:**
- `app/Enums/NotificationChannelType.php` - Add the case and its `label()`, `configRules()` (one `config.<field>` entry per stored field, a sensitive one `required`: editing relaxes it once stored), `sensitiveFields()` (encrypted at rest, never sent back to the form), `routeValue()` and `configSummary()` (shown in the channel list, never a sensitive field). `routeValue()` must be non-empty for a usable config: `sendToChannel()` skips the channel when it is not. The type picker is built from the enum, so there is nothing else to register.
- `app/Notifications/NotificationMessage.php` - Add `to{Channel}()` rendering method (success/failure differences key off `$this->type` and `$this->hasError()`). Escape every value with `e()` when the target renders HTML, as `toTelegram()` does.
- `app/Notifications/Concerns/HasChannelRouting.php` - Add `to{Channel}()` delegation method, add an entry to `CHANNEL_MAP` keyed by the type's `routeKey()`

**Channel class**, one of:
- **A package channel** that reads its token from `config/services.php`: set that config in `NotificationService::refreshVendorServiceConfig()` and add the type to the driver-cache reset list below it. The queue worker caches resolved drivers, so without the reset a second channel of the same type would send with the first one's token.
- **A custom channel**: `app/Notifications/Channels/{Channel}Channel.php` with a `send()` method that reads `$notifiable->channelConfig` and posts with the `PostsToEndpoint` trait (refuses redirects, throws on an HTTP error, returns the response). Throw on any failure, including an error reported in a 200 response body: `NotificationService` logs it, and the **Test** button turns it into an error toast. A user-entered URL must be validated with `SafeEndpointUrl`.

**Configuration UI:**
- `resources/js/components/configuration/notification-channel-modal.tsx` - Add the type to `NotificationChannelTypeValue` and a `configFields()` case listing its fields (`secret: true` renders a password input with the `'********'` placeholder once stored). The requests (`app/Http/Requests/Web/Configuration/*NotificationChannelRequest.php`) take the rules and the stored fields from `configRules()`, so they need no change.
- `resources/js/components/configuration/notification-channel-type-badge.tsx` - Map the type to the Heroicon of its `icon()`

**Tests:**
- `database/factories/NotificationChannelFactory.php` - Add a state named after the type: the routing test calls it by name
- `tests/Feature/Notifications/NotificationTest.php` - Add the type to the routing dataset, the `via()` test and the rendering dataset. For a custom channel, also to the HTTP-request and error/redirect datasets.
- `tests/Feature/Web/Configuration/NotificationChannelControllerTest.php` - Add the type to the "each type stores its fields" dataset

**Docs and translations:**
- `docs/docs/self-hosting/configuration/notification.md` - Add a section for the channel
- `docs/docs/index.md`, `docs/docs/self-hosting/configuration/index.md`, `README.md` - Add it to the channel lists
- Run `make update-translation` for the new form labels and hints

**Optional:**
- `composer.json` - Add notification channel package if needed
