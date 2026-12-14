<?php

namespace App\Http\Requests\Web\Concerns;

use App\Models\BackupJob;

/**
 * The `?job=` parameter of the snapshot and restore lists, which notifications
 * link to so the page opens on that job's logs.
 */
trait OpensLinkedJob
{
    /**
     * @return array<string, mixed>
     */
    protected function linkedJobRules(): array
    {
        return ['job' => ['nullable', 'string', 'max:26']];
    }

    /**
     * Whether the user may open the linked job; a missing job is reported on
     * the page instead (see linkedJob()).
     */
    protected function mayOpenLinkedJob(): bool
    {
        $job = $this->findLinkedJob();

        return $job === null || $this->user()->can('view', $job);
    }

    /**
     * The link as the page opens it: the job's logs, or why not.
     *
     * @return array{id: string|null, error: string|null}
     */
    public function linkedJob(): array
    {
        $id = $this->query('job');

        if (! is_string($id) || $id === '') {
            return ['id' => null, 'error' => null];
        }

        return $this->findLinkedJob() !== null
            ? ['id' => $id, 'error' => null]
            : ['id' => null, 'error' => __('Job not found: :id', ['id' => $id])];
    }

    private function findLinkedJob(): ?BackupJob
    {
        $id = $this->query('job');

        return is_string($id) && $id !== '' ? BackupJob::find($id) : null;
    }
}
