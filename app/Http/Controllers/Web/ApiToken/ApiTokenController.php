<?php

namespace App\Http\Controllers\Web\ApiToken;

use App\Enums\Ability;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\ApiToken\CreateApiTokenRequest;
use App\Http\Requests\Web\ApiToken\DeleteApiTokenRequest;
use App\Http\Requests\Web\ApiToken\ListApiTokensRequest;
use App\Http\Resources\Web\Ability\AbilityResource;
use App\Http\Resources\Web\ApiToken\ApiTokenResource;
use App\Http\Toast;
use App\Queries\PersonalAccessTokenQuery;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Sanctum\PersonalAccessToken;

class ApiTokenController extends Controller
{
    public function index(ListApiTokensRequest $request): Response
    {
        return Inertia::render('api-token/index', [
            'tokens' => fn () => ApiTokenResource::list(PersonalAccessTokenQuery::visibleTo($request->user())->get()),
            // A scoped token may only carry abilities its user holds.
            'abilityGroups' => fn () => AbilityResource::groups(Ability::heldBy($request->user())),
        ]);
    }

    /**
     * The plain-text token is flashed: shown once, never kept in the history.
     */
    public function store(CreateApiTokenRequest $request): RedirectResponse
    {
        $token = $request->user()->createToken($request->name(), $request->abilities());

        Inertia::flash('apiToken', $token->plainTextToken);

        return to_route('api-tokens.index');
    }

    public function destroy(DeleteApiTokenRequest $request, PersonalAccessToken $token): RedirectResponse
    {
        $token->delete();

        Toast::success(__('API token revoked successfully.'));

        return back();
    }
}
