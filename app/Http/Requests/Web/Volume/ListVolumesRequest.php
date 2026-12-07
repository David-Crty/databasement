<?php

namespace App\Http\Requests\Web\Volume;

use App\Http\Requests\Web\Concerns\ListsRecords;
use Illuminate\Foundation\Http\FormRequest;

class ListVolumesRequest extends FormRequest
{
    use ListsRecords;

    /**
     * Every member may list the volumes of their organization.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->listRules();
    }

    protected function sortableColumns(): array
    {
        return ['name', 'type', 'created_at'];
    }
}
