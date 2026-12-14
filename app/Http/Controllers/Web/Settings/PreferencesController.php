<?php

namespace App\Http\Controllers\Web\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Settings\ShowPreferencesRequest;
use App\Http\Requests\Web\Settings\UpdatePreferencesRequest;
use App\Http\Toast;
use Illuminate\Support\Facades\Cookie;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/**
 * Theme and language. The theme lives in the browser (localStorage), the
 * language in the `locale` cookie read by SetLocale.
 */
class PreferencesController extends Controller
{
    public function edit(ShowPreferencesRequest $request): Response
    {
        /** @var array<string, string> $locales */
        $locales = config('app.available_locales', []);

        return Inertia::render('settings/preferences', [
            'locales' => collect($locales)
                ->map(fn (string $label, string $code) => ['value' => $code, 'label' => $label])
                ->values()
                ->all(),
        ]);
    }

    /**
     * A full page load, so the app starts again in the new language.
     */
    public function update(UpdatePreferencesRequest $request): HttpResponse
    {
        Cookie::queue('locale', $request->locale(), 60 * 24 * 365);

        Toast::success(__('Preference saved successfully!'));

        return Inertia::location(route('preferences.edit'));
    }
}
