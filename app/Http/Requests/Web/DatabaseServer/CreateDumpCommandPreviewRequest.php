<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Http\Requests\Web\DatabaseServer\Concerns\ReadsUnsavedConnection;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The dump command preview of the database server form.
 */
class CreateDumpCommandPreviewRequest extends FormRequest
{
    use ReadsUnsavedConnection;

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->connectionFieldRules();
    }

    /**
     * Identifies what the preview's version probe connects with, so a probe
     * is reused only for the same connection.
     */
    public function connectionKey(): string
    {
        $fields = collect($this->all())->except(['dump_flags', 'dump_format', 'dump_privileges', 'database_paths'])->sortKeys()->all();

        return json_encode([$this->user()?->getAuthIdentifier(), $fields], JSON_THROW_ON_ERROR);
    }
}
