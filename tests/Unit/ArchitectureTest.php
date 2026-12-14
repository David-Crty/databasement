<?php

use Illuminate\Filesystem\Filesystem;
use Lorisleiva\Actions\Concerns\AsAction;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;
use Symfony\Component\Finder\SplFileInfo;

arch('actions are named after their outcome')
    ->expect('App\Actions')
    ->classes()
    ->toHaveSuffix('Action')
    ->ignoring('App\Actions\Fortify');

arch('actions expose handle()')
    ->expect('App\Actions')
    ->classes()
    ->toHaveMethod('handle')
    ->ignoring('App\Actions\Fortify');

arch('actions are objects that can be faked')
    ->expect('App\Actions')
    ->classes()
    ->toUseTraits([AsObject::class, AsFake::class])
    ->ignoring('App\Actions\Fortify');

arch('actions never become controllers, jobs, commands or listeners')
    ->expect('App\Actions')
    ->classes()
    ->not->toUseTrait(AsAction::class)
    ->ignoring('App\Actions\Fortify');

arch('actions are not final, so they can be mocked')
    ->expect('App\Actions')
    ->classes()
    ->not->toBeFinal()
    ->ignoring('App\Actions\Fortify');

arch('actions do not depend on an edge or on request context')
    ->expect('App\Actions')
    ->not->toUse([
        'App\Http',
        'App\Mcp',
        'App\Console',
        'Inertia',
        'Laravel\Mcp',
        'Illuminate\Http\Request',
        'Illuminate\Support\Facades\Auth',
        'Illuminate\Support\Facades\Request',
        'Illuminate\Support\Facades\Session',
        'App\Services\CurrentOrganization',
        'auth',
        'request',
        'session',
    ])
    ->ignoring('App\Actions\Fortify');

// Not an arch() rule: resolving App\Services' dependencies loads the Azure SDK,
// whose PHP 8.4 deprecations would be reported on every run.
test('nothing depends on Livewire or Mary UI any more', function () {
    $offenders = collect(['app', 'routes', 'config', 'resources/views', 'tests'])
        ->flatMap(fn (string $directory) => (new Filesystem)->allFiles(dirname(__DIR__, 2)."/{$directory}"))
        ->reject(fn (SplFileInfo $file) => $file->getRealPath() === __FILE__)
        ->filter(fn (SplFileInfo $file) => preg_match('/\\\\?(Livewire|Mary)\\\\|<livewire:|wire:(model|click|navigate)|<x-mary-/', $file->getContents()) === 1)
        ->map(fn (SplFileInfo $file) => $file->getRelativePathname())
        ->values();

    expect($offenders)->toBeEmpty();
});

arch('web controllers expose only resource methods or __invoke')
    ->expect('App\Http\Controllers\Web')
    ->classes()
    ->not->toHavePublicMethodsBesides(['index', 'create', 'store', 'show', 'edit', 'update', 'destroy', '__invoke', 'callAction', 'middleware', 'getMiddleware'])
    ->ignoring([
        // Pre-Inertia controllers outside the page edge (probes, OAuth, Adminer, downloads).
        'App\Http\Controllers\Web\HealthCheckController',
        'App\Http\Controllers\Web\OAuthController',
    ]);

arch('web controllers leave validation and authorization to form requests')
    ->expect('App\Http\Controllers\Web')
    ->not->toUse(['abort', 'abort_if', 'abort_unless', 'validator', 'Illuminate\Support\Facades\Validator', 'Illuminate\Validation\ValidationException'])
    ->ignoring([
        'App\Http\Controllers\Web\HealthCheckController',
        'App\Http\Controllers\Web\OAuthController',
        'App\Http\Controllers\Web\AdminerController',
        'App\Http\Controllers\Web\SnapshotDownloadController',
    ]);

test('web form requests are named after their endpoint', function () {
    $offenders = collect((new Filesystem)->allFiles(dirname(__DIR__, 2).'/app/Http/Requests/Web'))
        ->reject(fn (SplFileInfo $file) => str_contains($file->getRelativePath(), 'Concerns'))
        ->map(fn (SplFileInfo $file) => $file->getFilenameWithoutExtension())
        ->reject(fn (string $class) => preg_match('/^(List|Show|Create|Update|Delete)[A-Za-z]+Request$/', $class) === 1)
        ->values();

    expect($offenders)->toBeEmpty();
});

test('every action has its own test', function () {
    $root = dirname(__DIR__, 2);
    $untested = collect((new Filesystem)->allFiles("{$root}/app/Actions"))
        ->filter(fn (SplFileInfo $file) => str_ends_with($file->getFilename(), 'Action.php'))
        ->map(fn (SplFileInfo $file) => $file->getRelativePathname())
        ->reject(fn (string $path) => is_file("{$root}/tests/Feature/Actions/".substr($path, 0, -4).'Test.php'))
        ->values();

    expect($untested)->toBeEmpty();
});

test('tests fake time with travelTo() and HTTP by URL', function () {
    $offenders = collect((new Filesystem)->allFiles(dirname(__DIR__)))
        ->reject(fn (SplFileInfo $file) => $file->getRealPath() === __FILE__)
        ->filter(fn (SplFileInfo $file) => preg_match('/Carbon::setTestNow\(|Http::fake\(\s*\)/', $file->getContents()) === 1)
        ->map(fn (SplFileInfo $file) => $file->getRelativePathname())
        ->values();

    expect($offenders)->toBeEmpty();
});
