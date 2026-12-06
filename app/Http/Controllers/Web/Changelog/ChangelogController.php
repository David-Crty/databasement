<?php

namespace App\Http\Controllers\Web\Changelog;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Changelog\ListChangelogRequest;
use App\Services\VersionInfo;
use App\Support\Changelog;
use Inertia\Inertia;
use Inertia\Response;

class ChangelogController extends Controller
{
    public function index(ListChangelogRequest $request, VersionInfo $versionInfo): Response
    {
        return Inertia::render('changelog/index', [
            'html' => fn () => Changelog::html(),
            'currentVersion' => fn () => $versionInfo->current(),
        ]);
    }
}
