<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Http\Requests\Web\DatabaseServer\Concerns\ReadsUnsavedConnection;
use Illuminate\Foundation\Http\FormRequest;

/**
 * "Test SSH" on the database server form.
 */
class CreateSshConnectionTestRequest extends FormRequest
{
    use ReadsUnsavedConnection;

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...$this->connectionFieldRules(),
            'database_type' => ['nullable', 'string'],
            ...$this->sshRules(),
        ];
    }
}
