<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\LogoutResponse as LogoutResponseContract;
use Laravel\Fortify\Fortify;
use Symfony\Component\HttpFoundation\Response;

/**
 * Fortify's logout response, plus clearing the encrypted Inertia history so the
 * pages of the session that ended cannot be read back with the back button. A
 * location response, so an Inertia visit lands on a full page load.
 */
class LogoutResponse implements LogoutResponseContract
{
    public function toResponse($request): Response
    {
        Inertia::clearHistory();

        return $request->wantsJson()
            ? new JsonResponse('', 204)
            : Inertia::location(Fortify::redirects('logout', '/'));
    }
}
