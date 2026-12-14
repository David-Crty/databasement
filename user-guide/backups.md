# Backups

> Databasement allows you to create on-demand backups of your databases. Backups are processed asynchronously, so you can continue using the application while they run.

# Backups

Databasement allows you to create on-demand backups of your databases. Backups are processed asynchronously, so you can continue using the application while they run.

## How Backups Work

When you create a backup, Databasement:

1. Connects to the database server (via SSH tunnel if configured)
2. Runs the appropriate dump command for the database type
3. Compresses the output with the configured compressor (gzip, zstd, or encrypted 7-Zip)
4. Transfers the compressed file to the selected storage volume
5. Creates a snapshot record with metadata

### Backup Commands

Databasement uses native database tools for reliable backups:

**MariaDB** (10.2 and later):
```bash
mariadb-dump --single-transaction --routines --add-drop-table --hex-blob --quote-names --skip_ssl \
  --host='...' --port='...' --user='...' --password='...' 'database_name'
```

**MySQL** (and MariaDB below 10.2), using the bundled Oracle client:
```bash
/opt/mysql-client/bin/mysqldump --single-transaction --routines --add-drop-table --hex-blob --quote-names --ssl-mode=DISABLED \
  --host='...' --port='...' --user='...' --password='...' 'database_name'
```

**PostgreSQL:**
```bash
PGPASSWORD='...' pg_dump --clean --if-exists --no-owner --no-privileges --quote-all-identifiers \
  --host='...' --port='...' --username='...' 'database_name'
```

**SQLite:**
```bash
sqlite3 '/path/to/database.sqlite' ".backup 'dump.db'"
```

This creates a consistent snapshot and is safe for databases running in WAL mode.

**Firebird:**
```bash
gbak -b -g -user '...' -password '...' '/path/to/source.fdb' stdout
```

**MongoDB:**
```bash
mongodump --host='...' --port='...' --username='...' --password='...' \
  --authenticationDatabase='admin' --db='database_name' --archive
```

**Redis/Valkey:**
```bash
redis-cli -h '...' -p '...' -a '...' --no-auth-warning --rdb -
```

Except for SQLite and SQL Server, whose dumps need a real file and are compressed once written, these commands write the dump to stdout and it is piped straight into the compressor, so only the compressed archive is ever written to disk. A dump that fails partway fails the backup.

## Excluding Tables

Each backup configuration of a MySQL / MariaDB or PostgreSQL server can leave tables out of its dumps. Turn on **Exclude tables** under **What to back up** and enter bare table names (no schema prefix), separated by commas or new lines, for example `web_api_log, audit_log`. The list applies to every database that backup dumps, so a daily backup can skip log tables while a weekly one keeps everything.

- **MySQL / MariaDB**: each name is qualified with the database being dumped (`--ignore-table=mydb.web_api_log`).
- **PostgreSQL**: each name becomes `--exclude-table-and-children="web_api_log"`, matching the table in every schema along with its partitions. The match is case-sensitive. This needs `pg_dump` 16 or later, which the Docker image ships; a native install must provide it too.

Names may contain letters, digits, `_` and `$`, up to 64 characters for MySQL / MariaDB and 63 for PostgreSQL (its default identifier limit), with at most 200 names. Names that match no table are ignored.

:::warning Excluded tables are not in the snapshot
A restore leaves an excluded table as it is on the target, but **Drop and recreate database before restore** removes it with the rest of the database.
:::

## Failed Backups

If a backup fails, check:

1. **Database connectivity**: Can Databasement still connect to the server?
2. **Disk space**: Is there enough space on the storage volume?
3. **Permissions**: Does the database user have backup privileges?
4. **Timeout**: Large databases may need more time

Failed backup reasons are logged and visible in the snapshot details.

A failed upload to a volume is retried on its own, after 30 seconds, 2 minutes and 5 minutes, reusing the same backup file. If the last attempt fails too, the backup fails without dumping the database again; volumes that did receive the file keep their copy.

## Cancelling a Backup

A pending or running backup can be cancelled from its row on the **Snapshots** page or from its job logs. The backup stops at its next step, or within 30 seconds while a dump or a script runs, and is not retried. An upload in progress finishes first, and the copies already uploaded are deleted. Cancelling requires the `run-backups` ability.

## Retention Policies

Retention policies control how long backups are kept before being automatically deleted. Databasement offers two retention strategies:

### Simple (Days-Based)

The simplest option: keep all backups for a specified number of days.

**Example:** With `retention_days = 30`, any backup older than 30 days is automatically deleted.

| Day | Backups Kept |
|-----|--------------|
| 1-30 | All backups |
| 31+ | Deleted |

**Best for:** Short-term backup needs, development environments, or when storage cost isn't a concern.

### GFS (Grandfather-Father-Son)

A tiered retention strategy that keeps recent backups for quick recovery while preserving older snapshots for long-term archival — without keeping every single backup.

**How it works:**

| Tier | What it keeps | Example |
|------|---------------|---------|
| **Daily** (Son) | The N most recent backups | Keep last 7 backups |
| **Weekly** (Father) | 1 backup per week for N weeks | Keep 1/week for 4 weeks |
| **Monthly** (Grandfather) | 1 backup per month for N months | Keep 1/month for 12 months |

**Example with default values (7 daily, 4 weekly, 12 monthly):**

After running daily backups for a year, you'll have approximately:
- **7 recent backups** (last 7 days)
- **4 weekly backups** (one from each of the past 4 weeks)
- **12 monthly backups** (one from each of the past 12 months)

**Total: ~23 backups** instead of 365 — saving significant storage while maintaining recovery points across the entire year.

```
Timeline visualization:

Today ◄─────────────────────────────────────────────── 1 year ago
  │                                                        │
  ├── Daily ──┤ (7 backups)                                │
  │           │                                            │
  ├── Weekly ─────────┤ (4 backups)                        │
  │                   │                                    │
  └── Monthly ─────────────────────────────────────────────┘ (12 backups)
```

**Best for:** Production environments, compliance requirements, or when you need long-term recovery options without excessive storage costs.

:::info Per-Database Retention
Retention policies are applied **per database**, not per server. If you backup 3 databases with GFS (7 daily), each database keeps its own 7 most recent backups — totaling 21 backups across all databases.
:::

### Choosing a Retention Policy

| Scenario | Recommended Policy |
|----------|-------------------|
| Development/testing | Simple: 7-14 days |
| Small production app | Simple: 30 days |
| Business-critical data | GFS: 7d/4w/12m |
| Compliance requirements | GFS: 14d/8w/24m |

:::tip
You can disable any GFS tier by leaving it empty. For example, setting only "Monthly: 12" keeps just one backup per month for a year.
:::

## Best Practices

### Before Production Backups

1. **Test the connection** before creating backups
2. **Verify restore** by testing a restore to a development server
3. **Monitor disk space** on your storage volumes

### Backup Sizing

Compressed backup sizes vary, but as a rough guide:
- A 1GB database typically compresses to 100-300MB
- Text-heavy data compresses better than binary data

### Security Considerations

- Use dedicated backup users with minimal required privileges
- Store backups in secure, encrypted storage when possible
- Regularly test your restore process
