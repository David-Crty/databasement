<?php

namespace App\Http\Middleware;

use App\Http\Toast;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * The demo user may open every form but never save one: a write is answered
 * with the read-only notice instead of an error.
 */
class BlockDemoWrites
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->isDemo() !== true) {
            return $next($request);
        }

        Toast::warning(__('Demo mode is enabled. Changes cannot be saved.'));
        $request->session()->flash('demo_notice', true);

        return back();
    }
}
