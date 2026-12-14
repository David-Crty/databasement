<?php

namespace App\Http\Requests\Web\ScheduledRestore;

use App\Http\Requests\Api\V1\SaveScheduledRestoreRequest;
use App\Http\Requests\Web\ScheduledRestore\Concerns\SavesScheduledRestore;
use App\Models\ScheduledRestore;

class UpdateScheduledRestoreRequest extends SaveScheduledRestoreRequest
{
    use SavesScheduledRestore;

    public function authorize(): bool
    {
        return $this->user()->can('update', $this->scheduledRestore());
    }

    public function scheduledRestore(): ScheduledRestore
    {
        /** @var ScheduledRestore */
        return $this->route('scheduledRestore');
    }
}
