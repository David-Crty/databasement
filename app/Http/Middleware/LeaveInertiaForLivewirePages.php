<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Router;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * While both stacks coexist, an Inertia visit redirected to a page still
 * served by Livewire (saving a form, then landing on the dashboard) would get
 * HTML back instead of a page object. Such a redirect becomes a full page
 * load. Deleted with the last Livewire page.
 */
class LeaveInertiaForLivewirePages
{
    public function __construct(private readonly Router $router) {}

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if (! $request->header('X-Inertia') || ! $response instanceof RedirectResponse) {
            return $response;
        }

        try {
            $route = $this->router->getRoutes()->match(Request::create($response->getTargetUrl()));
        } catch (\Throwable) {
            return $response;
        }

        return $route->getAction('livewire_component') !== null
            ? Inertia::location($response->getTargetUrl())
            : $response;
    }
}
