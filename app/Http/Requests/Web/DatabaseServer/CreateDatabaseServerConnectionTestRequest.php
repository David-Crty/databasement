<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Http\Requests\Web\DatabaseServer\Concerns\ReadsUnsavedConnection;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * "Test Connection" on the database server form.
 */
class CreateDatabaseServerConnectionTestRequest extends FormRequest
{
    use ReadsUnsavedConnection;

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $input = $this->connectionInput();

        return [
            ...$this->connectionFieldRules(),
            ...$this->connectionRules()->testConnectionRules($input),
            ...($input->sshEnabled ? $this->sshRules() : []),
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $type = $this->databaseType();

                if ($type?->identifiesDatabasesByPath() && $this->databasePaths() === []) {
                    $validator->errors()->add('database_paths', __('Add at least one :type database path before testing the connection.', [
                        'type' => $type->label(),
                    ]));
                }
            },
        ];
    }
}
