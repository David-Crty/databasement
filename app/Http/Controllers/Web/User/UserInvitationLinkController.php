<?php

namespace App\Http\Controllers\Web\User;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\User\ShowUserInvitationLinkRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;

/**
 * A pending user's invitation link, fetched when asked for rather than sent
 * with every row of the users list.
 */
class UserInvitationLinkController extends Controller
{
    public function show(ShowUserInvitationLinkRequest $request, User $user): JsonResponse
    {
        return response()->json(['url' => $user->getInvitationUrl()]);
    }
}
