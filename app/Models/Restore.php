<?php

namespace App\Models;

use App\Models\Scopes\DatabaseServerOrganizationScope;
use Database\Factories\RestoreFactory;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @mixin IdeHelperRestore
 */
class Restore extends Model
{
    /** @use HasFactory<RestoreFactory> */
    use HasFactory;

    use HasUlids;

    protected static function booted(): void
    {
        // Tenancy is inherited from the server the restore wrote to, matching
        // ScheduledRestore. Without it every by-id lookup crosses organizations.
        static::addGlobalScope(new DatabaseServerOrganizationScope('target_server_id'));

        // Delete the associated job when restore is deleted
        static::deleting(function (Restore $restore) {
            $restore->job->delete();
        });
    }

    protected $fillable = [
        'backup_job_id',
        'snapshot_id',
        'snapshot_file_id',
        'target_server_id',
        'schema_name',
        'options',
        'triggered_by_user_id',
        'scheduled_restore_id',
        'checksum_verified',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'options' => 'array',
            'checksum_verified' => 'boolean',
        ];
    }

    /**
     * Get a restore option value.
     */
    public function getOption(string $key, mixed $default = null): mixed
    {
        return is_array($this->options) ? ($this->options[$key] ?? $default) : $default;
    }

    /**
     * @return BelongsTo<Snapshot, Restore>
     */
    public function snapshot(): BelongsTo
    {
        return $this->belongsTo(Snapshot::class);
    }

    /**
     * The specific snapshot copy this restore reads from; null = auto-pick
     * the first available copy at run time.
     *
     * @return BelongsTo<SnapshotFile, Restore>
     */
    public function snapshotFile(): BelongsTo
    {
        return $this->belongsTo(SnapshotFile::class);
    }

    /**
     * @return BelongsTo<DatabaseServer, Restore>
     */
    public function targetServer(): BelongsTo
    {
        return $this->belongsTo(DatabaseServer::class, 'target_server_id');
    }

    /**
     * @return BelongsTo<User, Restore>
     */
    public function triggeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by_user_id');
    }

    /**
     * @return BelongsTo<BackupJob, Restore>
     */
    public function job(): BelongsTo
    {
        return $this->belongsTo(BackupJob::class, 'backup_job_id');
    }

    /**
     * @return BelongsTo<ScheduledRestore, Restore>
     */
    public function scheduledRestore(): BelongsTo
    {
        return $this->belongsTo(ScheduledRestore::class);
    }
}
