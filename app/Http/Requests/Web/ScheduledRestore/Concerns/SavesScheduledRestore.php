<?php

namespace App\Http\Requests\Web\ScheduledRestore\Concerns;

use App\Models\DatabaseServer;
use Illuminate\Validation\Validator;

/**
 * The form's own messages, on top of the rules it shares with the REST API
 * (SaveScheduledRestoreRequest, which the web requests extend).
 */
trait SavesScheduledRestore
{
    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            ...parent::messages(),
            'source_server_id.required' => __('Please select a source server.'),
            'source_database_name.required' => __('Please select the source database.'),
            'target_server_id.required' => __('Please select a target server.'),
            'backup_schedule_id.required' => __('Please select a schedule.'),
            'backup_schedule_id.exists' => __('The selected schedule does not exist.'),
        ];
    }

    /**
     * Refuse the application's own database as the destination before the
     * action does, with the form's message.
     */
    public function withValidator(Validator $validator): void
    {
        parent::withValidator($validator);

        $validator->after(function (Validator $validator): void {
            $targetId = $this->input('target_server_id');
            $schemaName = $this->input('schema_name');
            $target = is_string($targetId) ? DatabaseServer::query()->find($targetId) : null;

            if ($target instanceof DatabaseServer && is_string($schemaName) && $target->isAppDatabase($schemaName)) {
                $validator->errors()->add('schema_name', __('Cannot restore over the application database.'));
            }
        });
    }

    /**
     * The attributes the scheduled restore actions take.
     *
     * @return array<string, mixed>
     */
    public function scheduledRestoreAttributes(): array
    {
        /** @var array<string, mixed> */
        return $this->validated();
    }
}
