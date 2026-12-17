# Changelog

> All notable changes to Databasement are documented here. The format follows
> [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to
> [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Each section covers one minor version; every entry is prefixed with the patch release
that shipped it. Releases before 1.0.0 are only listed on
[GitHub Releases](https://github.com/David-Crty/databasement/releases).

## [1.12] - 2026-12-17 {#v1-12}

### Added

- `1.12.1` A failed backup upload is retried after 30 seconds, 2 minutes and 5 minutes from the archive already on disk, so a network or storage hiccup no longer means dumping the database again. If every attempt fails, the backup fails until its next scheduled run instead of being retried by the queue, which still retries dump failures. Agent-backed servers get this once their agent is updated ([#847](https://github.com/David-Crty/databasement/pull/847))
- `1.12.1` The interface can be used in Brazilian Portuguese, picked as Português (Brasil) in Preferences ([#818](https://github.com/David-Crty/databasement/pull/818))

### Changed

- `1.12.0` The web interface is rebuilt with Inertia, React and TypeScript in place of Livewire and Mary UI. Pages, URLs and translations stay the same and the look stays close, and the REST API's database server endpoints now also accept the optional `ssl_enabled`, `srv_enabled` and `connection_options` fields, like the form ([#817](https://github.com/David-Crty/databasement/pull/817))

### Fixed

- `1.12.1` A retried backup no longer leaves behind the copy its failed attempt uploaded, which verification reported as missing and which stayed on the volume after the snapshot was deleted. Deleting a snapshot whose copy is already gone from its volume now logs a warning ([#850](https://github.com/David-Crty/databasement/pull/850))
- `1.12.0` Retention now also prunes failed and cancelled snapshots, so the copies that did upload when another volume failed no longer pile up. They expire with the days cutoff, or with the daily tier under GFS, and never take a keep slot. A failed upload also removes its partial file from the volume (agent-backed servers once their agent is updated). The first cleanup after upgrading prunes every old failed snapshot outside the window; partial files left by earlier versions must be removed by hand ([#845](https://github.com/David-Crty/databasement/pull/845))
- `1.12.0` A form field's validation error disappears as soon as the field is edited, instead of staying until the next submit, and after a failed save the focus lands on the field the new error belongs to ([#840](https://github.com/David-Crty/databasement/pull/840))

### Security

- `1.12.2` The Docker image runs PHP 8.5.14, which fixes 15 CVEs, including shell escaping bypasses with legacy charsets (CVE-2026-128988, CVE-2026-150185), mysqlnd over-reads on server packets (CVE-2026-151083) and OPcache/JIT memory corruption (CVE-2026-150690, CVE-2026-150691). The image moves to Alpine 3.25 and sqlpackage now runs on .NET 10, as .NET 8 is end of life; the PostgreSQL 16 and 19 clients are still included ([#853](https://github.com/David-Crty/databasement/pull/853))

## [1.11] - 2026-11-30 {#v1-11}

### Added

- `1.11.0` PostgreSQL 19 servers can be backed up and restored: the image ships the PostgreSQL 19 client, and each server is handled by the client of its own major when one is installed ([#795](https://github.com/David-Crty/databasement/pull/795))
- `1.11.0` The SSL toggle now applies to Redis servers, so endpoints that only accept TLS (ElastiCache, Redis Cloud, Upstash) can be tested and backed up. The connection is encrypted but the certificate is not verified, as with MySQL and PostgreSQL, and client certificates are not supported ([#796](https://github.com/David-Crty/databasement/pull/796), [#797](https://github.com/David-Crty/databasement/pull/797))

### Security

- `1.11.0` The Docker image picks up fixes for Snyk findings in the Symfony filesystem and http-foundation packages, the MongoDB tools (rebuilt with a patched Go toolchain), sqlpackage, FrankenPHP and the Alpine base packages ([#794](https://github.com/David-Crty/databasement/pull/794))

## [1.10] - 2026-11-17 {#v1-10}

### Added

- `1.10.12` Google Drive can be used as a backup volume, with OAuth credentials (client ID, client secret and refresh token) and an optional target folder ([#761](https://github.com/David-Crty/databasement/pull/761))
- `1.10.12` The credentials of a volume that holds snapshots can be updated, so a rotated key or a revoked Google Drive token no longer strands its snapshots. The location stays locked, and new credentials are only saved if a connection test with them succeeds ([#786](https://github.com/David-Crty/databasement/pull/786))
- `1.10.12` `php artisan key:reencrypt` re-encrypts every stored credential with the current `APP_KEY`, finishing a key rotation, and `--check` confirms that `APP_PREVIOUS_KEYS` can be dropped. The docs describe the full rotation procedure, including keeping encrypted backups readable ([#757](https://github.com/David-Crty/databasement/pull/757))
- `1.10.12` The Snapshots search and the API filters also match snapshot comments ([#782](https://github.com/David-Crty/databasement/pull/782))
- `1.10.11` Notifications can be sent to PushPlus, with an optional delivery channel and group topic, which the generic webhook could not reach. A message PushPlus rejects, such as one with a wrong token, makes the test notification fail instead of reporting success ([#774](https://github.com/David-Crty/databasement/pull/774))
- `1.10.11` The database server list can be filtered by database type, like the Snapshots list ([#764](https://github.com/David-Crty/databasement/pull/764))
- `1.10.9` `TLS_CA_BUNDLE` points SSO and remote agent connections at a PEM file to trust instead of the system CAs, so an identity provider or Databasement server whose certificate comes from a private CA, or is self-signed, can be used. `TLS_VERIFY=false` skips verification, for testing only ([#755](https://github.com/David-Crty/databasement/pull/755))
- `1.10.7` Setting `ANALYTICS_SNIPPET` adds your own analytics tag, such as Umami or Plausible, to the head of every page, including the pages of logged-in users. Nothing is added while it is empty ([#724](https://github.com/David-Crty/databasement/pull/724))
- `1.10.4` "Backup selected databases" in the database server row menu backs up only the databases you pick, for that one run, such as just the ones an application update touches. Scheduled backups keep their full scope. On a server backed up through an agent in all or pattern mode, the choice is among the databases that configuration has backed up before. Redis servers do not offer it ([#711](https://github.com/David-Crty/databasement/pull/711))
- `1.10.3` The Snapshots and Restores lists show duration in its own sortable column, and the Snapshots list does the same for size, so the slowest or largest jobs can be found at a glance. The status cell no longer repeats them, but a running job still shows its elapsed time there ([#710](https://github.com/David-Crty/databasement/pull/710))
- `1.10.3` The database server page shows the total size of its completed snapshots next to their count ([#709](https://github.com/David-Crty/databasement/pull/709))
- `1.10.2` The database server list shows an Agent badge next to the name of each server backed up through an agent, green when it is online and red when it is offline or never connected, with the agent name in a popover. On the Agents page, an outdated version badge explains on hover that the agent Docker image needs updating ([#708](https://github.com/David-Crty/databasement/pull/708))
- `1.10.1` API tokens can be limited to chosen abilities when created from Settings → API Tokens, and the token list shows each token's access. A scoped token can only do what its abilities cover, even for a super admin; existing tokens keep full access ([#526](https://github.com/David-Crty/databasement/pull/526))
- `1.10.0` Snapshots of a server run through a remote agent can be deleted, by hand or through retention, when the app cannot reach their volume: the files it cannot delete are handed to the agent, and the snapshot shows as Deleting until the agent reports. Agents older than 1.10.0 are never handed these deletions, which fail after waiting the backup job timeout, so upgrade agents along with the server ([#695](https://github.com/David-Crty/databasement/pull/695))

### Changed

- `1.10.0` Artisan commands no longer read the database while booting, so `php artisan key:generate --show` from the install docs returns at once where the database is unreachable, instead of after more than 100 seconds ([#697](https://github.com/David-Crty/databasement/pull/697))

### Removed

- `1.10.6` The startup log and the Volumes page no longer warn about deprecated `AWS_*` variables when `AWS_REGION` or `AWS_DEFAULT_REGION` is set. On EKS with IRSA, Pod Identity or ECS, the platform injects them and S3 volumes without access keys rely on them, so the advice to remove them was wrong. The `BACKUP_*` warning on the Backup configuration page is gone too ([#714](https://github.com/David-Crty/databasement/pull/714))

### Fixed

- `1.10.12` GFS retention keeps the right snapshot for each month in its monthly tier when it runs at the end of a month, instead of skipping a shorter month, such as September on October 31, and deleting its snapshot ([#780](https://github.com/David-Crty/databasement/pull/780))
- `1.10.12` A local SQLite restore keeps the existing database file's permissions instead of resetting them to 0640, so an application relying on group write access keeps it. A failed copy no longer leaves a partial new file behind ([#785](https://github.com/David-Crty/databasement/pull/785))
- `1.10.12` SQLite backups over SFTP no longer fail when the WAL or SHM file is empty, as it is after an automatic checkpoint. An empty main database file still fails the backup ([#765](https://github.com/David-Crty/databasement/pull/765))
- `1.10.9` Adminer is the official 6.2.0 release with the Hever design, which has a dark mode, so hovered links, the edit icon and the Limit and Text length fields display correctly again ([#756](https://github.com/David-Crty/databasement/pull/756))
- `1.10.8` Choosing "Create new" for the SSH tunnel when editing a database server creates a new SSH configuration, instead of overwriting the existing one so that every other server sharing it silently tunnelled through the new host. The SSH connection test of a replacement private key no longer falls back to the stored passphrase, so a test can no longer pass while the next backup fails ([#738](https://github.com/David-Crty/databasement/pull/738))
- `1.10.8` Warnings and errors from the app and the agent go to stderr and everything else to stdout, so journald, Cockpit and Kubernetes tooling show their real level instead of marking agent errors as info. The Docker image now sets `LOG_CHANNEL=stdio`, so the app's own logs reach the container output instead of a file inside the container ([#736](https://github.com/David-Crty/databasement/pull/736))
- `1.10.5` MySQL backups on Amazon Aurora and RDS work again, instead of failing with "Access denied" since 1.10. Dumps no longer take a global read lock or carry the server's `GTID_PURGED` line, as before 1.10; add `--set-gtid-purged=ON` to the dump flags to keep it ([#713](https://github.com/David-Crty/databasement/pull/713))
- `1.10.1` Two backups of the same database that finish in the same second each get their own file, instead of the second overwriting the first so that deleting either snapshot, even a locked one, removed the file the other still used. Backup file names now end with a short random suffix ([#704](https://github.com/David-Crty/databasement/pull/704))
- `1.10.1` Deleting a database server, a volume or an organization removes its backup files first, and deletes nothing when a file cannot be removed, instead of leaving untracked files on unreachable storage. The web UI says so and the API answers 409; retry once the storage is reachable, or delete while keeping the files. Snapshots whose file an interrupted deletion already removed are no longer offered for download or restore ([#702](https://github.com/David-Crty/databasement/pull/702))
- `1.10.1` Volume names only need to be unique within an organization, so creating a volume no longer fails because another organization uses the name. A taken name answers 422 on the API instead of a server error, and merging organizations renames a clashing volume after the organization it came from, such as "Local (Acme)" ([#702](https://github.com/David-Crty/databasement/pull/702), [#704](https://github.com/David-Crty/databasement/pull/704))
- `1.10.1` A custom role still held by users can no longer be deleted, and the Roles screen asks to give its members another role first, instead of leaving them without any abilities. Deleting or merging an organization also removes its role assignments and direct ability grants ([#704](https://github.com/David-Crty/databasement/pull/704))
- `1.10.1` "Backup now" on a whole server shows each backup configuration as started, waiting for its agent to list the databases, or failed with the reason, instead of always saying every backup started. A single backup on an agent-backed server in all or pattern mode says the discovery was dispatched ([#702](https://github.com/David-Crty/databasement/pull/702))
- `1.10.1` A backup in all or pattern mode that matches no database, or whose server cannot be listed, records a failed job and sends a failure notification, instead of reporting that the backup started on the web, the API and MCP ([#704](https://github.com/David-Crty/databasement/pull/704))
- `1.10.1` Triggering a backup on a server whose backups are disabled says so (422 on the API, a tool error on MCP) instead of answering that permission is denied ([#704](https://github.com/David-Crty/databasement/pull/704))
- `1.10.1` A failed backup or restore sends its failure notification only once, and a restore that cannot be handed to its agent is now notified too ([#702](https://github.com/David-Crty/databasement/pull/702), [#704](https://github.com/David-Crty/databasement/pull/704))
- `1.10.1` Volumes in notify-only storage limit mode warn when a backup taken by a remote agent goes past the limit, and also when another target volume of the same backup failed ([#702](https://github.com/David-Crty/databasement/pull/702))
- `1.10.1` The Scheduled Restores page shows why a run was skipped, in words, including a restore that was rejected, such as a snapshot stored only on a local volume for a target run through an agent ([#704](https://github.com/David-Crty/databasement/pull/704))
- `1.10.1` Changing a server's SSH tunnel between password and key authentication, or enabling it, requires the new credential instead of saving a tunnel with none, and drops the credentials of the type no longer used along with an old key's passphrase ([#702](https://github.com/David-Crty/databasement/pull/702), [#704](https://github.com/David-Crty/databasement/pull/704))
- `1.10.1` The API refuses with 409 to delete a backup schedule still used by backups or scheduled restores of any organization, instead of failing with a server error, and rejects a scheduled restore onto the application's own database when it is saved ([#702](https://github.com/David-Crty/databasement/pull/702))
- `1.10.1` Snapshots and scheduled restores just created through the API return their default values instead of `null` ([#704](https://github.com/David-Crty/databasement/pull/704))
- `1.10.1` The MCP restore tool answers with a tool error when a restore cannot be handed to its agent, and API, MCP and console messages stay in English whatever `APP_LOCALE` says ([#702](https://github.com/David-Crty/databasement/pull/702))
- `1.10.1` A stuck agent job is failed even when its "lost contact" log line cannot be written ([#702](https://github.com/David-Crty/databasement/pull/702))
- `1.10.0` **Breaking:** The queue worker runs as the application user set by `PUID`/`PGID` instead of root, so the app can delete the backups it writes, and agents drop to that user too. The worker service is now the same image started with `ENABLE_QUEUE_WORKER`, `ENABLE_WEB_SERVER` and `ENABLE_SCHEDULER`; an old `command:` running `artisan queue:work` still works with a warning but its arguments are ignored, and the Helm chart no longer reads `worker.command`. Backups outside `/data` written by an older worker need a one-off `chown`, described in the "Migrate to 1.10" page ([#696](https://github.com/David-Crty/databasement/pull/696))
- `1.10.0` A snapshot whose file could not be deleted from its volume is kept, with the error shown on the copy left, so deleting it again or the next retention run retries instead of leaving an untracked file behind. One failed deletion no longer stops retention from cleaning up the other snapshots ([#694](https://github.com/David-Crty/databasement/pull/694))
- `1.10.0` Registering the first user creates the demo database server and backup again, instead of failing silently and leaving the new install empty ([#698](https://github.com/David-Crty/databasement/pull/698))

### Security

- `1.10.10` In the Docker image, supervisord, which runs as root, can no longer be controlled or reconfigured by the application user: its unused control socket is gone and its configuration ships root-owned and read-only in `/etc/supervisor` instead of the app-writable `/config`. The image can now also start with a read-only root filesystem ([#763](https://github.com/David-Crty/databasement/pull/763))
- `1.10.9` With generic OIDC, a login is only linked by email to an existing user when the provider sends `email_verified: true`, so nobody can take over an account by registering its email address on the provider ([GHSA-mh6w-2cch-w8v8](https://github.com/David-Crty/databasement/security/advisories/GHSA-mh6w-2cch-w8v8)). A provider that sends no such claim, such as Microsoft Entra ID, gets an explanatory error instead: set `OAUTH_OIDC_TRUST_EMAIL_WITHOUT_VERIFIED_CLAIM=true` only if users cannot change their own email there. Linking no longer clears the user's password, and if OIDC was enabled, check the `oauth_identities` table for identities you do not recognise
- `1.10.9` Webhook, Gotify, Discord and Slack notifications no longer follow redirects, so an endpoint can no longer bounce deliveries to the instance metadata address, and a redirect counts as a failed delivery. The test-notification toast only shows the HTTP status of a failure, instead of part of the response or the webhook URL ([#758](https://github.com/David-Crty/databasement/pull/758))
- `1.10.6` The Docker image ships PHP 8.5.12, which fixes CVE-2026-109618 and CVE-2026-109619. The base image moves from FrankenPHP 1.12 to 1.13, as upstream no longer rebuilds the 1.12 tags ([#716](https://github.com/David-Crty/databasement/pull/716))
- `1.10.2` The social login library (`laravel/socialite`) is updated to 5.30.0, which fixes a token replay in its Facebook OIDC provider (CWE-294). Databasement only uses the generic OIDC provider, so it was not exploitable ([#707](https://github.com/David-Crty/databasement/pull/707))

## [1.9] - 2026-10-11 {#v1-9}

### Added

- `1.9.1` Snapshots can be deleted in bulk from the Snapshots page, by selecting a page or every snapshot matching the current filters, and the API gains single and bulk delete endpoints. Bulk deletes run on the queue worker, and the list shows queued snapshots as Deleting until they are gone ([#686](https://github.com/David-Crty/databasement/pull/686))
- `1.9.1` The Helm chart can run any number of remote agents under `agents.<name>`, alongside the server or on their own with `app.enabled: false`, and the agent token dialog shows the environment variables plus Docker Compose, Helm and Docker snippets pinned to the server's minor version. The chart's Service now routes web traffic only to app pods, never to worker pods ([#685](https://github.com/David-Crty/databasement/pull/685))
- `1.9.1` In demo mode, visitors can run restores and download and delete snapshots through a dedicated `demo` role. Their deletes are never carried out, so the demo data stays intact ([#687](https://github.com/David-Crty/databasement/pull/687))
- `1.9.0` The Agents page shows each agent's version next to the server's, and the sidebar warns when an agent runs an older minor version or is too old to report one. Agents are compatible with any server of the same minor version, so upgrade agents whenever the server moves to a new minor ([#681](https://github.com/David-Crty/databasement/pull/681))
- `1.9.0` Each backup configuration can list tables to leave out of its dumps by bare name, applied to every database the backup dumps, so log tables no longer need one `--ignore-table` flag per database in Extra Dump Flags. PostgreSQL exclusion needs `pg_dump` 16 or later (shipped in the Docker image), and agents older than 1.9.0 ignore the list and dump every table ([#554](https://github.com/David-Crty/databasement/pull/554))
- `1.9.0` A pending or running backup or restore can be cancelled from the snapshot and restore lists or from its logs. The job stops within 30 seconds, is neither retried nor reported as failed, and the copies it already uploaded are deleted; a restore cancelled mid-way can leave the target database partially restored ([#674](https://github.com/David-Crty/databasement/pull/674))
- `1.9.0` Command output from jobs run by a remote agent shows live in the job logs, as it already did for jobs on the app's own queue ([#672](https://github.com/David-Crty/databasement/pull/672))
- `1.9.0` A backup whose remote agent goes silent for 10 minutes while a dump runs is retried, instead of waiting out the whole job timeout, and an agent whose job was taken away stops its dump. The job logs show the last heartbeat of a running command and warn once it is two minutes old. Agents older than 1.9.0 keep the previous behaviour ([#671](https://github.com/David-Crty/databasement/pull/671))

### Changed

- `1.9.2` Backups of MySQL, MariaDB, PostgreSQL, MongoDB, Redis/Valkey and Firebird stream the dump straight into the compressor, so only the archive lands on disk and large databases need about half the temporary space. SQLite and SQL Server keep writing the dump to a file first. Archives keep the same format, so restores and agents of any version are unaffected ([#689](https://github.com/David-Crty/databasement/pull/689))

### Fixed

- `1.9.3` Updating a database server through the API keeps every backup configuration whose `id` is sent back, instead of deleting it and creating a new one. An `id` belonging to another server is rejected and nothing is changed ([#692](https://github.com/David-Crty/databasement/pull/692))
- `1.9.3` Snapshots left without a backup configuration by earlier API updates are linked back to their server's configuration when the server has exactly one, so retention applies to them again. Snapshots kept on purpose after removing a configuration from such a server are linked too, so the next cleanup may delete them ([#693](https://github.com/David-Crty/databasement/pull/693))
- `1.9.3` The organization switcher shows as an icon when the sidebar is collapsed instead of being clipped, and clicking it expands the sidebar ([#691](https://github.com/David-Crty/databasement/pull/691))
- `1.9.2` A backup or restore failed by the stuck-job recovery sends its failure notification and records the reason in its log, instead of failing in silence. A remote agent stopped by SIGTERM or SIGINT mid-job, as when its pod is evicted, says so in the job's log ([#688](https://github.com/David-Crty/databasement/pull/688))
- `1.9.2` SQL Server and Firebird servers created or updated through the API keep their host, port and credentials, which were dropped on save, and Firebird database paths containing backslashes are accepted
- `1.9.2` A manual backup run while an agent discovery is already in flight for it reports that the discovery is already running, instead of claiming a new one was dispatched
- `1.9.2` A zero or negative `per_page` on an API listing returns a page of results instead of failing with a server error
- `1.9.2` Database discovery run by a remote agent falls back to the database type's default port, instead of MySQL's 3306, when the server has none set

- `1.9.1` A MySQL, MariaDB or PostgreSQL server can use a Unix socket path as its host again: the form had rejected the `/` since host validation was tightened, so socket-based PostgreSQL servers could no longer be saved. MySQL and MariaDB backups, restores and connection tests now connect through the socket ([#684](https://github.com/David-Crty/databasement/pull/684))
- `1.9.0` A restore that times out while its remote agent is still running it now stops the agent at its next report, instead of letting it carry on and possibly revive the failed restore ([#673](https://github.com/David-Crty/databasement/pull/673))

## [1.8] - 2026-10-01 {#v1-8}

### Added

- `1.8.1` Database servers behind a remote agent can be restored onto, so a staging database the app cannot reach directly can be refreshed from a snapshot. Restores from the UI, the API, the MCP server and scheduled restores are all handed to the server's agent, which must run 1.8.1 or later; an agent restore runs once and is failed rather than retried when its agent disappears or never claims it. Before this, API, MCP and scheduled restores onto such a server were queued on the app, which cannot reach it ([#633](https://github.com/David-Crty/databasement/pull/633))
- `1.8.0` A scheduled restore that is disabled can still be run on demand: "Run now" asks for confirmation, runs the flow and leaves it paused, so a flow meant to run only manually no longer has to be enabled and disabled around every run. The button also reports the real outcome instead of always claiming success ([#626](https://github.com/David-Crty/databasement/pull/626))

### Fixed

- `1.8.4` Backups run by a remote agent whose dump takes longer than five minutes are no longer reset and handed out again mid-dump, which restarted them: the agent's claim on a backup now lasts as long as `backup.job_timeout`, as it already did for restores. A backup that times out stays failed even if its agent reports back late ([#651](https://github.com/David-Crty/databasement/pull/651))
- `1.8.3` Custom-format PostgreSQL snapshots are restored one table at a time by default, so databases using extensions that bring their own tables and foreign keys (such as pgAgent) no longer fail to restore on foreign key errors. The restore dialog offers "Parallel restore (4 jobs)" for custom-format snapshots of large databases that do not use such extensions ([#642](https://github.com/David-Crty/databasement/pull/642))
- `1.8.2` Restoring a PostgreSQL snapshot with an owner works on servers connected as their bootstrap superuser (usually `postgres`), where it failed on `REASSIGN OWNED`: the database is handed to the owner before the restore and the dump is restored as that owner. On managed servers (RDS, Azure, Cloud SQL) the connection user still needs membership in the owner role, and the error now names the missing `GRANT` ([#636](https://github.com/David-Crty/databasement/pull/636))
- `1.8.1` Jobs run by remote agents are reported like jobs on the app's own queue: a backup completed by an agent sends the success notification, a backup or restore whose agent stops responding is failed with a notification, and a database discovery the agent cannot run records a failed snapshot and notifies instead of failing silently. A discovery whose pattern matches no database completes without backups rather than failing, and a manually triggered discovery is skipped while one is already running for the same backup ([#634](https://github.com/David-Crty/databasement/pull/634))
- `1.8.0` MySQL 5.5 and 5.6 and MariaDB below 10.2 can be backed up: the image now ships Oracle's MySQL client alongside `mariadb-dump` and each server is dumped with the client its version needs, which also retires the 1.7.1 workaround that dropped stored routines from the dumps of MySQL 26.x servers. The dump command preview on the server form names the client the backup would really run ([#627](https://github.com/David-Crty/databasement/pull/627)) ([#628](https://github.com/David-Crty/databasement/pull/628))

### Security

- `1.8.2` **Breaking:** Google, GitHub and gitlab.com sign-in only logs in users who already exist, since these providers accept any account holder. To let one of them create accounts again, set `OAUTH_GOOGLE_AUTO_CREATE_USERS`, `OAUTH_GITHUB_AUTO_CREATE_USERS` or `OAUTH_GITLAB_AUTO_CREATE_USERS` to `true`, ideally after restricting access on the provider side; generic OIDC and self-hosted GitLab still follow `OAUTH_AUTO_CREATE_USERS` ([#641](https://github.com/David-Crty/databasement/pull/641))
- `1.8.2` The v1 REST API and the `/mcp` endpoint accept only user tokens; agent tokens are limited to the agent endpoints ([#637](https://github.com/David-Crty/databasement/pull/637))
- `1.8.2` Database names reach the dump and restore clients in a form they cannot mistake for one of their own options, and names starting with a dash are rejected by the backup form, the API, scheduled restores and the MCP restore tool ([#640](https://github.com/David-Crty/databasement/pull/640))
- `1.8.2` Extra dump flags are checked against the denied options in their abbreviated and `--loose-` prefixed spellings too, which `mysqldump`, `mariadb-dump` and `pg_dump` all accept ([#639](https://github.com/David-Crty/databasement/pull/639))

## [1.7] - 2026-09-18 {#v1-7}

### Added

- `1.7.15` The Snapshots page filters on flags through an "All Snapshots / File missing / Locked" dropdown, so locked snapshots can be found without scanning every row; links to `?fileMissing=1` in older notification emails still open the missing-file filter ([#618](https://github.com/David-Crty/databasement/pull/618))
- `1.7.15` The interface is available in Simplified Chinese ([#538](https://github.com/David-Crty/databasement/pull/538))
- `1.7.14` SSH tunnels have an optional compression setting, on the database server form and the SSH config API, which trades CPU for bandwidth when the tunnel runs over a slow link ([#543](https://github.com/David-Crty/databasement/pull/543))
- `1.7.13` The French, Spanish, Greek and Traditional Chinese interfaces are fully translated and use consistent wording: about 38% of the strings fell back to English in each locale, and page titles, path validation messages and several flash messages could not be translated at all ([#602](https://github.com/David-Crty/databasement/pull/602)) ([#603](https://github.com/David-Crty/databasement/pull/603))
- `1.7.12` The v1 REST API is rate limited, 300 requests a minute per access token by default; `API_RATE_LIMIT` raises or lowers the ceiling and `0` turns it off where a gateway already throttles. The agent daemon routes and the web interface are not affected ([#524](https://github.com/David-Crty/databasement/pull/524))
- `1.7.11` Super admins can list the database servers of every organization at once, from a searchable overview opened on the Configuration → Organizations page, with the latest backup status of each server and a shortcut that switches to its organization and opens the server or its jobs ([#521](https://github.com/David-Crty/databasement/pull/521))
- `1.7.11` The changelog is written for the people who run Databasement and published as a page in the application, linked from the sidebar and the update dialog, and on the documentation site ([#600](https://github.com/David-Crty/databasement/pull/600))
- `1.7.9` Snapshots can carry a free-text comment and be locked, which excludes them from automatic cleanup and blocks manual deletion until unlocked ([#522](https://github.com/David-Crty/databasement/pull/522))
- `1.7.4` A restore from a PostgreSQL snapshot that preserves ownership and privileges can now set the owner of the restored database, and the one-off restore API accepts `options.owner_user` as scheduled restores already did ([#525](https://github.com/David-Crty/databasement/pull/525)) ([#577](https://github.com/David-Crty/databasement/pull/577))
- `1.7.4` PostgreSQL servers have an optional connection database field, defaulting to `postgres`, for managed providers (Heroku, RDS, Neon) whose roles are not allowed to connect to `postgres` ([#560](https://github.com/David-Crty/databasement/pull/560))
- `1.7.1` SSH tunnel configurations can be managed through the REST API at `/api/v1/database-server-ssh-configs`, with optional server-side key generation, so a pipeline can create one and pass its id to the database server endpoint ([#493](https://github.com/David-Crty/databasement/pull/493)) ([#496](https://github.com/David-Crty/databasement/pull/496))
- `1.7.0` A backup configuration can target several storage volumes: the database is dumped once and the archive uploaded to each, and the Restore modal and the download button let you pick the copy when a snapshot has more than one ([#478](https://github.com/David-Crty/databasement/pull/478))
- `1.7.0` PostgreSQL servers have a "Use SSL" option that requires TLS on every connection ([#490](https://github.com/David-Crty/databasement/pull/490)) ([#491](https://github.com/David-Crty/databasement/pull/491))
- `1.7.0` Each volume copy of a snapshot has its own badge on the snapshot list, coloured by state (failed upload with the error, missing file, still uploading), and the download picker shows the archive size ([#495](https://github.com/David-Crty/databasement/pull/495))

### Changed

- `1.7.10` Every button that triggers a server request shows a spinner while the request is in flight, including per-row actions and form submits ([#599](https://github.com/David-Crty/databasement/pull/599))
- `1.7.1` Job logs keep the start and the end of a command's output, note what was dropped, and are written at most once per second, so a dump emitting many warnings no longer makes the interface crawl ([#497](https://github.com/David-Crty/databasement/pull/497))

### Deprecated

- `1.7.0` The `volume_id` and `volume` keys of the v1 backup API are kept but deprecated in favour of `volume_ids` and `volumes` ([#478](https://github.com/David-Crty/databasement/pull/478))

### Fixed

- `1.7.15` The Previous and Next pagination buttons show their label instead of the raw `pagination.previous` and `pagination.next` keys ([#619](https://github.com/David-Crty/databasement/pull/619))
- `1.7.12` The `latest` Docker image is published from the release tag only, so it can no longer be overwritten by a concurrent build of `main` that carries no version number, which blanked the version badge and the update dialog. The tip of `main` is published as `edge` ([#601](https://github.com/David-Crty/databasement/pull/601))
- `1.7.10` A form that fails validation raises a toast, expands the collapsed section holding the first invalid field and scrolls it into view with focus; the connection test buttons validate the same way ([#598](https://github.com/David-Crty/databasement/pull/598))
- `1.7.9` A command log no longer shows a running spinner forever when the job dies before the command finishes (queue timeout, killed worker, fatal error); it is marked failed together with the job ([#541](https://github.com/David-Crty/databasement/pull/541))
- `1.7.8` PostgreSQL servers below version 17 are dumped with the PostgreSQL 16 client, now shipped in the image alongside the 18 client, so their snapshots restore back into the server they came from; when no matching client exists, the job log warns that the snapshot may only load into a newer server ([#595](https://github.com/David-Crty/databasement/pull/595)) ([#596](https://github.com/David-Crty/databasement/pull/596))
- `1.7.5` Page navigation no longer stops working until a manual refresh once the version modal has rendered, a regression from the UI library upgrade in 1.7.4 ([#580](https://github.com/David-Crty/databasement/pull/580))
- `1.7.4` Plain-format PostgreSQL restores fail on the first SQL error instead of being reported as completed with the data untouched ([#550](https://github.com/David-Crty/databasement/pull/550)) ([#562](https://github.com/David-Crty/databasement/pull/562))
- `1.7.4` Encrypted snapshots of PostgreSQL custom-format, Redis, MongoDB, MSSQL and Firebird dumps restore again instead of failing with "output file not found" ([#551](https://github.com/David-Crty/databasement/pull/551)) ([#561](https://github.com/David-Crty/databasement/pull/561))
- `1.7.3` Deleting a row from a later page of a list no longer sends you back to page one; only filter changes reset the page ([#517](https://github.com/David-Crty/databasement/pull/517))
- `1.7.2` A backup running longer than 90 seconds is no longer handed to a second queue worker that dumped the same snapshot concurrently: the queue's `retry_after` now follows the backup job timeout, duplicate deliveries are dropped, and workers restart when the timeout changes ([#488](https://github.com/David-Crty/databasement/pull/488)) ([#510](https://github.com/David-Crty/databasement/pull/510))
- `1.7.1` Backups of MySQL servers on the new year-based version scheme (26.x) work again: the MariaDB dump client's `--routines` flag, which fails on them, is dropped with a warning in the job log ([#494](https://github.com/David-Crty/databasement/pull/494)) ([#498](https://github.com/David-Crty/databasement/pull/498))

### Security

- `1.7.14` Setting a password from an invitation re-reads the invitation from the database on every step, instead of acting on the state the page was rendered with, and the Adminer window builds its address from the route rather than taking it from the browser ([#606](https://github.com/David-Crty/databasement/pull/606))
- `1.7.13` The toast helpers are no longer part of the client-facing method surface of every interactive page, where the browser could call them to display an arbitrary message; copy-to-clipboard confirmations are now rendered without a server round trip ([#605](https://github.com/David-Crty/databasement/pull/605))
- `1.7.8` The Azure custom blob endpoint rejects link-local and instance metadata addresses, as the S3 endpoints already did, and the SFTP, FTP and SMB host fields only accept hostnames and IP addresses ([#594](https://github.com/David-Crty/databasement/pull/594))
- `1.7.8` Records looked up by id through the web and REST routes are resolved with the organization context in place, so an id from another organization is not found instead of being returned; policies now also check that the record belongs to the current organization ([#591](https://github.com/David-Crty/databasement/pull/591))
- `1.7.8` The Redis password is masked in logged commands; it was stored in cleartext in the job logs, which every member of the organization can read ([#593](https://github.com/David-Crty/databasement/pull/593))
- `1.7.7` The job logs modal checks the view permission wherever the job id comes from, so a job from another organization cannot be opened by setting the id from the browser ([#589](https://github.com/David-Crty/databasement/pull/589))
- `1.7.6` Looking up a single job through the REST API or the MCP job status tool only finds jobs in the current organization ([#584](https://github.com/David-Crty/databasement/pull/584))
- `1.7.6` The bundled web server only executes `public/index.php`; any other `.php` file under `public/` returns 404 instead of running ([#585](https://github.com/David-Crty/databasement/pull/585))
- `1.7.6` Dump flags that choose where the dump client writes or loads options from (such as `--result-file`, `--file`, `--out`, `--rdb` and `/targetfile`) are rejected per engine, and the MSSQL dump flags are now validated by the API too ([#583](https://github.com/David-Crty/databasement/pull/583))
- `1.7.6` The `ssh_config_id` accepted by the database server API must belong to the current organization ([#582](https://github.com/David-Crty/databasement/pull/582))
- `1.7.3` Restore records are scoped to their organization, so a restore from another organization cannot be viewed or deleted by id; cross-organization notification links to snapshots resolve again ([#516](https://github.com/David-Crty/databasement/pull/516))
- `1.7.3` The post-backup and post-restore hook scripts can only be edited by super admins; notification channel URLs reject link-local and instance metadata addresses; SQLite and Firebird database paths are validated ([#515](https://github.com/David-Crty/databasement/pull/515))
- `1.7.2` Snapshots and scheduled restores are scoped to their organization by default and a restore source must belong to the same organization as its target; database host fields are restricted to hostnames and IP addresses, S3 endpoints reject link-local and instance metadata addresses, SQLite and Firebird paths and agent-reported filenames are validated, and `/health/debug` requires authentication ([#511](https://github.com/David-Crty/databasement/pull/511))
- `1.7.0` Bumped `concurrently` to pull in `shell-quote` 1.9.0, fixing a denial of service (CVE-2026-13311) ([#486](https://github.com/David-Crty/databasement/pull/486))

## [1.6] - 2026-07-27 {#v1-6}

### Added

- `1.6.9` Samba/SMB shares are a native volume type, so backups can target Windows or Samba shares without mounting them on the host; the volumes guide also explains how to use NFS through a host mount and a Local volume ([#411](https://github.com/David-Crty/databasement/pull/411))
- `1.6.8` Volumes can carry a storage limit in GB: a backup whose upload would push the volume over the limit fails before uploading, without retry, and sends a notification explaining why; the volume list shows current usage next to the limit ([#458](https://github.com/David-Crty/databasement/pull/458))
- `1.6.8` A per-volume notify-only option for the storage limit uploads the backup anyway and sends a warning notification instead of failing it ([#462](https://github.com/David-Crty/databasement/pull/462))
- `1.6.8` Traditional Chinese (zh-TW) translation ([#456](https://github.com/David-Crty/databasement/pull/456))
- `1.6.7` New `user:reset-password` Artisan command to reset a user's password from the command line when email delivery is not configured ([#453](https://github.com/David-Crty/databasement/pull/453))
- `1.6.6` MongoDB servers can use SRV connection strings (`mongodb+srv://`, as used by MongoDB Atlas) and pass extra connection options such as `tls=true` or `replicaSet=rs0`; the password is masked in logged dump and restore commands ([#444](https://github.com/David-Crty/databasement/pull/444))
- `1.6.5` Azure Blob Storage volume type, with an optional custom endpoint for sovereign clouds, Azure-compatible gateways and the Azurite emulator ([#443](https://github.com/David-Crty/databasement/pull/443))
- `1.6.3` Optional multithreaded compression for zstd and 7z, off by default, spreads compression across all CPU cores for local and remote-agent backups; the compression level is now a slider capped per algorithm (9 for gzip and 7z, 19 for zstd) ([#436](https://github.com/David-Crty/databasement/pull/436))
- `1.6.0` Roles are editable at runtime: the new Roles tab under Configuration lets super admins build custom roles from a catalogue of abilities alongside the built-in Admin, Member, Operator and Viewer roles, and users can be granted extra abilities on top of their role in each organization ([#409](https://github.com/David-Crty/databasement/pull/409))
- `1.6.0` The documentation site is versioned per minor release, with a version switcher in the navbar and older versions served under their own path ([#427](https://github.com/David-Crty/databasement/pull/427))

### Changed

- `1.6.10` Maintenance release with no application changes
- `1.6.7` MySQL and MariaDB dumps no longer repeat every column name on every `INSERT` row, which inflated dump size for no benefit since Restore recreates each table from the dump before inserting its rows ([#452](https://github.com/David-Crty/databasement/pull/452))
- `1.6.5` The multithreaded compression setting also applies to decompression during Restore, so zstd and 7z snapshots are decompressed across all CPU cores ([#442](https://github.com/David-Crty/databasement/pull/442))
- `1.6.5` Configuration screens share a consistent card heading and table layout that stacks on small screens, tooltips on table buttons also show on small screens, and the Organizations card no longer shows its title twice ([#441](https://github.com/David-Crty/databasement/pull/441))
- `1.6.1` Maintenance release with internal changes only
- `1.6.0` Create and edit pages for agents, database servers and volumes have a Back button in the header, and the volume list shows the volume type as a badge with its icon

### Fixed

- `1.6.12` The Docker image declares port 2226, so reverse proxies such as Traefik detect the port the app listens on instead of the base image's 80 and 443 ([#485](https://github.com/David-Crty/databasement/pull/485))
- `1.6.11` The registration and password forms (forgot, reset, confirm) show validation errors inline and keep non-secret fields filled in after a failed submit, instead of bouncing back to a blank form ([#482](https://github.com/David-Crty/databasement/pull/482))
- `1.6.9` Snapshots on Local volumes can be downloaded when the queue worker and the web server run as different users, as in the stock Docker setup; directories created by backups were private to the worker, so downloads returned 404 ([#473](https://github.com/David-Crty/databasement/pull/473))
- `1.6.8` Backup jobs no longer hang when the mail server is unreachable: outgoing mail times out (`MAIL_TIMEOUT`, default 10 seconds), notification errors are logged instead of stalling or failing the job, one broken channel no longer blocks delivery to the others, and Discord, Telegram and Pushover channels pick up an edited token without a worker restart ([#466](https://github.com/David-Crty/databasement/pull/466))
- `1.6.8` The logo link honours a subpath in `APP_URL` when the app is hosted behind a reverse proxy under a prefix ([#459](https://github.com/David-Crty/databasement/pull/459))
- `1.6.6` Tab content such as the commands in the "How to update?" modal and the agent token instructions was invisible in production builds ([#451](https://github.com/David-Crty/databasement/pull/451))
- `1.6.4` PostgreSQL TLS connections work in the Docker image: the application user inherited an unreadable `HOME`, which made the PostgreSQL client silently fall back to an unencrypted connection with `sslmode=prefer` or fail outright with `sslmode=require` ([#438](https://github.com/David-Crty/databasement/pull/438))
- `1.6.2` Links inside older documentation versions stay within that version instead of jumping to the latest docs ([#429](https://github.com/David-Crty/databasement/pull/429))
- `1.6.0` Configuration screens no longer glitch at narrow widths: ability badges stay on one line with the roles table scrolling horizontally, the two Adminer alerts are spaced apart, and long values such as `TRUSTED_PROXIES` are truncated with the full value shown on hover

## [1.5] - 2026-06-26 {#v1-5}

### Added

- `1.5.6` A new Operator role sits between Viewer and Member: it can run Backups and Restores, download Snapshots and manage Restores, but cannot change server, volume or schedule configuration, delete Snapshots or manage users ([#408](https://github.com/David-Crty/databasement/pull/408))
- `1.5.4` Hook scripts can run after every successful Backup and Restore, configured under Configuration → Backup; they receive the job context as `BACKUP_*` / `RESTORE_*` environment variables, stream their output into the job log, never fail the job on a non-zero exit, and post-backup hooks also run on remote agents. The server page now shows a copyable server ID for use in scripts ([#398](https://github.com/David-Crty/databasement/pull/398))
- `1.5.3` Organizations can be merged: merging one into another moves all of its database servers, volumes, agents and SSH configurations, combines the members (an existing role in the destination is kept), and deletes the source; merges and deletions now run as background jobs in a single transaction and are recorded in the log ([#401](https://github.com/David-Crty/databasement/pull/401))
- `1.5.3` Telegram notification channels take an optional Topic ID so messages go to a specific topic of a forum group ([#403](https://github.com/David-Crty/databasement/pull/403))
- `1.5.0` The remote agent Backup pathway is back: an agent installed next to the database connects to Databasement over outbound HTTPS, so firewalled environments no longer need inbound SSH access; the agent's connection status is shown in the Agents list, the server form and the server page ([#390](https://github.com/David-Crty/databasement/pull/390)) ([#394](https://github.com/David-Crty/databasement/pull/394))

### Changed

- `1.5.3` Success and failure notifications share one message format on every channel, including a single email template ([#404](https://github.com/David-Crty/databasement/pull/404))
- `1.5.2` Remote agents are no longer marked as Beta in the menu ([#388](https://github.com/David-Crty/databasement/pull/388)) ([#400](https://github.com/David-Crty/databasement/pull/400))

### Fixed

- `1.5.5` Deleting a Snapshot also removes the date folder it leaves empty on the volume, instead of letting empty folders pile up ([#405](https://github.com/David-Crty/databasement/pull/405)) ([#406](https://github.com/David-Crty/databasement/pull/406))
- `1.5.2` Saving or cancelling a database server edit takes you back to the page you came from instead of always landing on the server list ([#378](https://github.com/David-Crty/databasement/pull/378))
- `1.5.2` Failed Snapshots are once again left out of the Snapshot counters on the server list and server page, after the remote agent change in 1.5.0 undid that fix ([#397](https://github.com/David-Crty/databasement/pull/397))
- `1.5.1` Adminer is disabled for database servers reached through a remote agent, since those cannot be connected to directly ([#395](https://github.com/David-Crty/databasement/pull/395))
- `1.5.0` Failed Snapshots are no longer counted in the Snapshot counters on the server list and server page ([#377](https://github.com/David-Crty/databasement/pull/377))

### Security

- `1.5.6` The bundled SSH/SFTP library (phpseclib) is updated to 3.0.55, fixing CVE-2026-55599, where X.509 certificate validation could be made to send attacker-controlled outbound requests ([#407](https://github.com/David-Crty/databasement/pull/407))

## [1.4] - 2026-06-16 {#v1-4}

### Added

- `1.4.1` Greek is available as an interface language ([#372](https://github.com/David-Crty/databasement/pull/372))
- `1.4.1` PostgreSQL servers can back up ownership and privilege information; the choice is recorded in the snapshot so restores apply it regardless of the target server's own setting ([#370](https://github.com/David-Crty/databasement/pull/370))
- `1.4.0` Email notification channels accept multiple recipients ([#367](https://github.com/David-Crty/databasement/pull/367))
- `1.4.0` Backups can be enabled or disabled from the actions menu of the database server list ([#369](https://github.com/David-Crty/databasement/pull/369))

### Changed

- `1.4.2` The Docker image ships MongoDB's official `mongodump` and `mongorestore` (100.17.0, amd64 and arm64) instead of the Alpine edge package ([#379](https://github.com/David-Crty/databasement/pull/379))

### Removed

- `1.4.0` **Breaking:** The remote agent mode (`DATABASEMENT_URL`, the `agent:run` command, agent pages and API) is removed in favor of SSH tunnels; a migration drops the agent tables ([#365](https://github.com/David-Crty/databasement/pull/365))

### Fixed

- `1.4.2` SQL Server backups and restores work on arm64 images, where `sqlpackage` was previously shipped as a non-functional x64 binary ([#381](https://github.com/David-Crty/databasement/pull/381))
- `1.4.1` Restores are refused for snapshots that are not completed or have no backup file, background jobs no longer error when their record was deleted while they ran, and temporary SSH credential files are cleaned up when a tunnel fails to start ([#373](https://github.com/David-Crty/databasement/pull/373))
- `1.4.0` Weekly and monthly retention keeps the newest snapshot of each period instead of the oldest, so the monthly tier no longer lags by up to a month ([#364](https://github.com/David-Crty/databasement/pull/364))

## [1.3] - 2026-06-06 {#v1-3}

### Added

- `1.3.0` Scheduled Restores: the latest Snapshot of one server can be restored onto another server automatically on an existing backup schedule, managed from a new Scheduled Restores page and the API; a backup schedule in use by a Scheduled Restore can no longer be deleted ([#321](https://github.com/David-Crty/databasement/pull/321))
- `1.3.0` Built-in Adminer database browser: browse a registered server's data from its server page, enabled by default for admins and controlled from Configuration > Application, with read-only access for the demo user (not available for servers reached through an SSH tunnel or a remote agent) ([#199](https://github.com/David-Crty/databasement/pull/199))

### Fixed

- `1.3.1` Scheduled Restores require a source database name, hide Redis servers from the source picker and ask for the schedule before source and target; SQLite and Firebird destination paths are validated the same way in the Restore wizard, the Scheduled Restore wizard and the API, and the SQLite destination autocomplete suggests full file paths instead of bare file names ([#362](https://github.com/David-Crty/databasement/pull/362))

## [1.2] - 2026-06-03 {#v1-2}

### Added

- `1.2.11` Firebird 3, 4 and 5 databases can be backed up and restored; each `.fdb` file is selected by path like SQLite while keeping host, port and credentials, and the Backup and Restore forms accept path-style database names for it ([#357](https://github.com/David-Crty/databasement/pull/357)) ([#356](https://github.com/David-Crty/databasement/pull/356))
- `1.2.6` `OAUTH_ONLY_MODE=true` hides the password login form, rejects password logins server-side and turns off password reset; first-user registration still works so an instance can be set up before its identity provider is connected ([#332](https://github.com/David-Crty/databasement/pull/332))
- `1.2.5` PostgreSQL servers have a "Dump format" setting: the custom format writes `.dump` archives that are restored with 4 parallel `pg_restore` workers (the target server must be PostgreSQL 17 or newer); plain SQL stays the default ([#330](https://github.com/David-Crty/databasement/pull/330))
- `1.2.5` An Ed25519 SSH keypair can be generated from the database server form when using private key authentication; the public key is shown once with a copy button for the SSH server's `authorized_keys` file ([#324](https://github.com/David-Crty/databasement/pull/324))
- `1.2.4` Each database server has a read-only page, linked from its name in the list, that summarises connection, SSH, agent, backup and notification settings and shows the server's latest jobs; row actions move into a dropdown and every backup configuration gets a "Backup now" button ([#319](https://github.com/David-Crty/databasement/pull/319))
- `1.2.3` MySQL and MariaDB servers have a "Use SSL" toggle for managed databases that enforce TLS, such as Amazon RDS with `require_secure_transport=ON` ([#314](https://github.com/David-Crty/databasement/pull/314))
- `1.2.2` Microsoft SQL Server can be backed up and restored: backups are taken with Microsoft's `sqlpackage` tool and restores re-import them after dropping the existing target database ([#293](https://github.com/David-Crty/databasement/pull/293))
- `1.2.0` Multi-organization support: users can belong to several organizations, with a role per organization, and switch between them from the sidebar; database servers, volumes, agents, Snapshots and backup jobs belong to the current organization, and existing data is moved into a "Default" organization on upgrade ([#275](https://github.com/David-Crty/databasement/pull/275)) ([#282](https://github.com/David-Crty/databasement/pull/282))
- `1.2.0` Organizations are managed from Configuration → Organizations (create, edit, delete with resource checks, invitation links, member counts); organization admins manage the users of their own organization while super admins manage all ([#275](https://github.com/David-Crty/databasement/pull/275))
- `1.2.0` The API lists the caller's organizations at `GET /api/v1/user/organizations` and accepts an `X-Organization-Id` header to act in a given organization, the MCP server gains a tool to list organizations and switch context, and users created through OAuth join the organization of their invitation link or `OAUTH_DEFAULT_ORGANIZATION_ID` ([#275](https://github.com/David-Crty/databasement/pull/275))

### Changed

- `1.2.9` Maintenance release with no application changes
- `1.2.8` The Configuration → Application page lists `APP_DISPLAY_TIMEZONE` as the timezone setting instead of `TZ`
- `1.2.5` **Breaking:** SQL Server backups produce DACPAC instead of BACPAC files, so backups of on-premises instances no longer fail Azure compatibility validation; Snapshots taken before this release (`.bacpac.gz`) can no longer be restored ([#318](https://github.com/David-Crty/databasement/pull/318))
- `1.2.3` The Jobs page is split into separate Snapshots and Restores pages, notification links point at the right one, and the Restore modal opens from a server row, a Snapshot row or a "New Restore" button with the known fields pre-selected ([#308](https://github.com/David-Crty/databasement/pull/308))
- `1.2.3` The Snapshots and Restores lists are redesigned: rows are tinted by state, IDs are shown compactly with a popover and are searchable, the Created and Status columns are sortable, a Restore can be re-run from its row, and list polling drops from 5 to 30 seconds ([#312](https://github.com/David-Crty/databasement/pull/312))
- `1.2.0` Admins always see the delete and remove-from-organization buttons for users they have authority over; when a rule blocks the action (user in several organizations, last super admin), the confirmation dialog explains why ([#275](https://github.com/David-Crty/databasement/pull/275))

### Removed

- `1.2.3` The `MYSQL_CLI_TYPE` environment variable is no longer read; the MariaDB client is always used ([#314](https://github.com/David-Crty/databasement/pull/314))

### Fixed

- `1.2.12` A scheduled Backup in All or Pattern mode that cannot reach its database (host down, backup user removed) now records a failed Snapshot and sends the failure notification instead of producing nothing, so the dashboard, API and monitoring see the incident ([#359](https://github.com/David-Crty/databasement/pull/359))
- `1.2.10` Modal dialogs no longer extend behind the address and navigation bars of mobile browsers, keeping the close button and action row reachable ([#341](https://github.com/David-Crty/databasement/pull/341))
- `1.2.10` Timestamps on the health and debug pages are rendered in the display timezone ([#340](https://github.com/David-Crty/databasement/pull/340))
- `1.2.7` Timestamps are stored in UTC and rendered in `APP_DISPLAY_TIMEZONE` (the container entrypoint carries an existing `TZ` value over, in the Helm chart's worker and migration pods too), so jobs no longer show wrong durations or a false failed state when the web and worker containers disagree on the system timezone ([#336](https://github.com/David-Crty/databasement/pull/336))
- `1.2.4` The edit form no longer freezes for 30 seconds when the database host is unreachable: database discovery uses a 5-second connection timeout and is skipped for agent-backed servers ([#320](https://github.com/David-Crty/databasement/pull/320))
- `1.2.3` The default `postgres` database is included in the list of available PostgreSQL databases, so data stored there is no longer left out of backups ([#315](https://github.com/David-Crty/databasement/pull/315))
- `1.2.1` Backup jobs left running or pending after a queue worker crash are marked failed by the scheduled `jobs:recover-stuck` command (formerly `agent:recover-leases`) once they exceed the job timeout plus a 5-minute grace period ([#287](https://github.com/David-Crty/databasement/pull/287))
- `1.2.1` The update check no longer reports an older "latest version" from a stale cache after upgrading ([#288](https://github.com/David-Crty/databasement/pull/288))
- `1.2.1` SQLite backups no longer fail with "unable to open database file" on WAL-mode databases whose `-shm` file does not exist, because the `-readonly` flag is no longer passed to `sqlite3` ([#284](https://github.com/David-Crty/databasement/pull/284))

### Security

- `1.2.11` The `shell-quote` package pulled in by the local `npm` development tooling is upgraded to 1.8.4 to fix CVE-2026-9277 (command injection) ([#343](https://github.com/David-Crty/databasement/pull/343))
- `1.2.2` The SQL Server password is masked in logged `sqlpackage` commands

## [1.1] - 2026-05-06 {#v1-1}

### Added

- `1.1.0` **Breaking:** A database server can have several Backup configurations, each with its own schedule, volume, retention policy and database selection; API clients must send and read a `backups` array instead of the single `backup` object, with the database selection fields moved into each entry, and the MCP `trigger-backup` tool accepts an optional `backup_id` ([#212](https://github.com/David-Crty/databasement/pull/212))
- `1.1.0` Each Backup configuration on the database server list has its own "Backup now" button, so a single configuration can run without triggering all of them, and the success toast names which one ran ([#226](https://github.com/David-Crty/databasement/pull/226))

### Changed

- `1.1.7` The Configuration page is split into Application, Backup, Notification and Authentication tabs, each with its own URL ([#264](https://github.com/David-Crty/databasement/pull/264))
- `1.1.5` The theme follows the operating system's light or dark preference by default instead of always starting dark; the choice is stored in the browser, and an existing cookie preference is carried over on the next visit ([#262](https://github.com/David-Crty/databasement/pull/262))
- `1.1.4` The application runs on PHP 8.5 and Laravel 13; the Docker image ships PHP 8.5 and installs from source need it ([#239](https://github.com/David-Crty/databasement/pull/239))
- `1.1.2` The database server list uses fixed column widths, inline action icons instead of a dropdown menu, and a plain tooltip for the connection status ([#232](https://github.com/David-Crty/databasement/pull/232))

### Removed

- `1.1.4` Laravel Octane is gone and FrankenPHP serves requests directly; the `OCTANE_ENABLED`, `OCTANE_WORKERS` and `OCTANE_MAX_REQUESTS` variables no longer have any effect ([#237](https://github.com/David-Crty/databasement/pull/237))

### Fixed

- `1.1.7` Pagination controls follow the active theme instead of default Tailwind styling, no longer flash a scrollbar, and are translated in French and Spanish ([#277](https://github.com/David-Crty/databasement/pull/277))
- `1.1.7` Navigating between pages no longer flashes the wrong theme for an instant ([#276](https://github.com/David-Crty/databasement/pull/276))
- `1.1.6` Toast notifications are displayed on the login and other authentication pages
- `1.1.6` The Copy buttons in the "How to update?" dialog show their "Copied to clipboard" confirmation again instead of failing
- `1.1.4` SQLite no longer fails with "database is locked" under concurrent load: write transactions take their lock up front (`DB_TRANSACTION_MODE`, default `IMMEDIATE`), WAL journal mode is dropped because its sidecar files left stale locks and do not work on NFS volumes (so `DB_JOURNAL_MODE` no longer applies), and `db:wait` releases its connection between retries ([#236](https://github.com/David-Crty/databasement/pull/236))
- `1.1.4` `db:wait --check-migrations` keeps polling while migrations are pending instead of crashing with a stack trace ([#240](https://github.com/David-Crty/databasement/pull/240))
- `1.1.3` SQLite waits up to 5 seconds for a lock (`DB_BUSY_TIMEOUT`) and uses WAL journal mode (`DB_JOURNAL_MODE`), so the web server, queue worker and scheduler writing at the same time no longer fail with "database is locked" ([#233](https://github.com/David-Crty/databasement/pull/233))
- `1.1.3` The database server list fits on phone screens: the Backup and Jobs columns are hidden on small screens, and the per-configuration "Backup now" button only appears when a server has more than one Backup configuration ([#234](https://github.com/David-Crty/databasement/pull/234))
- `1.1.1` Running a version newer than the latest published release is reported as up to date instead of outdated ([#227](https://github.com/David-Crty/databasement/pull/227))
- `1.1.1` Backup labels on the database server list wrap on small screens instead of overflowing the card ([#228](https://github.com/David-Crty/databasement/pull/228))
- `1.1.0` Notifications after saving or deleting are shown as toasts that sit above other elements and have a proper close icon, replacing the inline status banners ([#224](https://github.com/David-Crty/databasement/pull/224))

## [1.0] - 2026-04-15 {#v1-0}

### Added

- `1.0.12` The snapshots API accepts a `filter[database_server_id]` parameter to list the snapshots of a single server ([#216](https://github.com/David-Crty/databasement/pull/216))
- `1.0.12` The footer shows whether a newer release is available and opens update instructions for Docker Compose, Helm and Docker with copy buttons; the check runs only on tagged builds, and untagged builds show their short commit hash instead ([#217](https://github.com/David-Crty/databasement/pull/217)) ([#222](https://github.com/David-Crty/databasement/pull/222))
- `1.0.10` Notification channels are managed as a list in Configuration (add, edit, delete and test each one) and can be assigned per database server; backups and restores can notify on success as well as failure, defaulting to failures only, and existing notification settings are migrated automatically ([#205](https://github.com/David-Crty/databasement/pull/205))
- `1.0.9` OIDC logins can be assigned a role from a group claim: `OAUTH_OIDC_ROLE_CLAIM` names the claim, `OAUTH_OIDC_ROLE_MAP_ADMIN`, `OAUTH_OIDC_ROLE_MAP_MEMBER` and `OAUTH_OIDC_ROLE_MAP_VIEWER` list the matching groups, and `OAUTH_OIDC_ROLE_STRICT` denies access to users in none of them; works with Keycloak, Authentik and Dex ([#202](https://github.com/David-Crty/databasement/pull/202))
- `1.0.8` Discord notifications can be sent through a webhook URL, without creating a bot or granting it server permissions ([#195](https://github.com/David-Crty/databasement/pull/195))
- `1.0.4` REST API endpoints to create, read, update and delete database servers, volumes and backup schedules, plus endpoints to test a database server or volume connection ([#178](https://github.com/David-Crty/databasement/pull/178))
- `1.0.3` Database servers accept extra dump flags (for example `--no-tablespaces` or `--column-statistics=0`) that are appended to the MySQL, PostgreSQL, MongoDB and Redis dump commands, with a preview of the resulting command; input is validated and each flag is shell-escaped ([#175](https://github.com/David-Crty/databasement/pull/175)) ([#177](https://github.com/David-Crty/databasement/pull/177))
- `1.0.0` Initial stable release

### Changed

- `1.0.11` The database server form merges database selection and backup configuration into a single step grouped by what, where, when and how long to keep, with a segmented retention picker and a live summary of the backup plan ([#210](https://github.com/David-Crty/databasement/pull/210))
- `1.0.5` Restores no longer drop and recreate the target database on MySQL and PostgreSQL, so schema ownership and grants set up outside the dump survive; the restore dialog gains a "drop and recreate" option for a clean slate and, on PostgreSQL, an option to transfer ownership of the restored database to a given user ([#185](https://github.com/David-Crty/databasement/pull/185))
- `1.0.5` The documentation site and the API reference display the released version ([#183](https://github.com/David-Crty/databasement/pull/183))
- `1.0.1` The `:latest` Docker image is also published on version releases, so it carries the version shown in the footer, and the Helm chart index is served from the root of the GitHub Pages site so `helm repo add` works without a `/charts` suffix ([#171](https://github.com/David-Crty/databasement/pull/171))

### Fixed

- `1.0.12` The two-factor challenge sends you back to the login page with an explanation instead of a 500 error when its session data can no longer be decrypted, and the setup key copy button works over plain HTTP ([#219](https://github.com/David-Crty/databasement/pull/219)) ([#223](https://github.com/David-Crty/databasement/pull/223))
- `1.0.12` The login page no longer fails to render when an OAuth provider is enabled, as the provider icons were looked up in the wrong icon set ([#218](https://github.com/David-Crty/databasement/pull/218)) ([#221](https://github.com/David-Crty/databasement/pull/221))
- `1.0.11` Helm: the worker container runs as UID 1000 instead of root, so local backups it writes can be read and downloaded by the web UI instead of returning 404; root-owned files already on the volume are fixed up on the first restart ([#215](https://github.com/David-Crty/databasement/pull/215))
- `1.0.11` Disabling notifications on a database server no longer blocks saving with an invisible "channels required" validation error ([#211](https://github.com/David-Crty/databasement/pull/211))
- `1.0.8` A failing Gotify or webhook notification no longer crashes the backup or restore job that triggered it, and errors from "send test notification" are shown to the user ([#197](https://github.com/David-Crty/databasement/pull/197))
- `1.0.7` Discord bot notifications are delivered again; the channel could not be resolved and every send failed ([#191](https://github.com/David-Crty/databasement/pull/191))
- `1.0.6` Deleting a database server that was the target of cross-server restores no longer leaves jobs stuck as "Pending" or "Unknown", and pending jobs can be cancelled from the Jobs page ([#188](https://github.com/David-Crty/databasement/pull/188))
- `1.0.5` An empty `TRUSTED_PROXIES` value falls back to the default private network ranges instead of trusting no proxy at all, which broke fresh Kubernetes installs ([#184](https://github.com/David-Crty/databasement/pull/184))
- `1.0.2` SQLite backups no longer miss recent writes on databases in WAL mode: the SQLite client's online backup is used instead of copying the file, remote SQLite over SFTP also fetches the `-wal` and `-shm` companion files (flagged best-effort when present), and a missing source file fails the backup instead of producing an empty one ([#174](https://github.com/David-Crty/databasement/pull/174))

[1.12]: https://github.com/David-Crty/databasement/compare/v1.11.0...v1.12.2
[1.11]: https://github.com/David-Crty/databasement/compare/v1.10.12...v1.11.0
[1.10]: https://github.com/David-Crty/databasement/compare/v1.9.3...v1.10.12
[1.9]: https://github.com/David-Crty/databasement/compare/v1.8.4...v1.9.3
[1.8]: https://github.com/David-Crty/databasement/compare/v1.7.15...v1.8.4
[1.7]: https://github.com/David-Crty/databasement/compare/v1.6.12...v1.7.15
[1.6]: https://github.com/David-Crty/databasement/compare/v1.5.6...v1.6.12
[1.5]: https://github.com/David-Crty/databasement/compare/v1.4.2...v1.5.6
[1.4]: https://github.com/David-Crty/databasement/compare/v1.3.1...v1.4.2
[1.3]: https://github.com/David-Crty/databasement/compare/v1.2.12...v1.3.1
[1.2]: https://github.com/David-Crty/databasement/compare/v1.1.7...v1.2.12
[1.1]: https://github.com/David-Crty/databasement/compare/v1.0.12...v1.1.7
[1.0]: https://github.com/David-Crty/databasement/compare/v1.0.0...v1.0.12
