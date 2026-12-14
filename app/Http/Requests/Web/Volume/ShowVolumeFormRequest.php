<?php

namespace App\Http\Requests\Web\Volume;

use App\Models\Volume;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The create and edit pages. The demo user may open them but not save.
 */
class ShowVolumeFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        $volume = $this->route('volume');

        return $this->user()->can('viewForm', $volume instanceof Volume ? $volume : Volume::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
