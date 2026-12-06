<?php

namespace App\Http\Requests\Web\Settings;

use App\Models\User;
use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;
use Inertia\Support\Header;
use Laravel\Fortify\Features;

class ShowTwoFactorRequest extends FormRequest
{
    /**
     * OAuth-only users don't have a password to use 2FA with.
     */
    public function authorize(): Response
    {
        /** @var User $user */
        $user = $this->user();

        if (! Features::enabled(Features::twoFactorAuthentication())) {
            return Response::deny();
        }

        return $user->isOAuth()
            ? Response::deny(__('Two-factor settings are not available for OAuth users.'))
            : Response::allow();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function account(): User
    {
        /** @var User */
        return $this->user();
    }

    /**
     * A partial reload (the sidebar poll, for one) only refreshes some props.
     */
    public function isPartialReload(): bool
    {
        return $this->hasHeader(Header::PARTIAL_COMPONENT);
    }
}
