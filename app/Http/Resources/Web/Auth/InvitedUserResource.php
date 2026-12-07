<?php

namespace App\Http\Resources\Web\Auth;

use App\Http\Resources\Web\WebResource;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * @mixin User
 */
class InvitedUserResource extends WebResource
{
    /**
     * @return array{name: string, email: string}
     */
    public function toArray(Request $request): array
    {
        return [
            'name' => $this->name,
            'email' => $this->email,
        ];
    }
}
