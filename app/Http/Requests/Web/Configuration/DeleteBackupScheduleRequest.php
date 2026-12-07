<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\BackupSchedule;
use Illuminate\Foundation\Http\FormRequest;

class DeleteBackupScheduleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->schedule());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function schedule(): BackupSchedule
    {
        /** @var BackupSchedule */
        return $this->route('schedule');
    }
}
