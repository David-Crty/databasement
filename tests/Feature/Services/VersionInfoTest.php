<?php

use App\Services\VersionInfo;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\Support\VersionInfoWithoutGit;

beforeEach(function () {
    config(['app.version' => null, 'app.commit_hash' => null]);
    Cache::forget(VersionInfo::CACHE_KEY);
});

test('the version is prefixed with v and the commit hash is shortened', function () {
    config(['app.version' => '1.2.0', 'app.commit_hash' => 'abc1234def']);

    $info = new VersionInfo;

    expect($info->current())->toBe('v1.2.0')
        ->and($info->commitHash())->toBe('abc1234');
});

test('a build without version or commit hash reports neither', function () {
    Http::fake(['api.github.com/*' => Http::response()]);

    expect((new VersionInfoWithoutGit)->toArray())->toMatchArray(['current' => null, 'commitHash' => null]);

    Http::assertSent(fn (Request $request) => str_starts_with($request->url(), 'https://api.github.com/'));
});

test('up to date, ahead and behind the latest release', function (string $current, string $latest, bool $upToDate) {
    Http::fake(['api.github.com/*' => Http::response(['tag_name' => $latest])]);
    config(['app.version' => $current]);

    expect((new VersionInfo)->toArray())->toMatchArray([
        'latest' => $latest,
        'upToDate' => $upToDate,
        'releaseUrl' => config('app.github_repo').'/releases/tag/'.$latest,
    ]);
})->with([
    'same' => ['v1.0.0', 'v1.0.0', true],
    'ahead' => ['v1.2.0', 'v1.0.0', true],
    'behind' => ['v1.0.0', 'v1.2.0', false],
]);

test('the latest release is cached, and reused when GitHub fails', function () {
    Http::fake(['api.github.com/*' => Http::response(['tag_name' => 'v1.2.3'])]);
    config(['app.version' => 'v1.0.0']);

    expect((new VersionInfo)->latest())->toBe('v1.2.3');

    Http::fake(['api.github.com/*' => Http::response([], 500)]);

    expect((new VersionInfo)->latest())->toBe('v1.2.3');
});

test('a failed check is cached too, so GitHub is not asked again', function () {
    Http::fake(['api.github.com/*' => Http::response([], 500)]);

    expect((new VersionInfo)->latest())->toBeNull()
        ->and((new VersionInfo)->latest())->toBeNull();

    Http::assertSentCount(1);
});

test('a build ahead of the latest release does not ask GitHub again', function () {
    Http::fake(['api.github.com/*' => Http::response(['tag_name' => 'v1.0.0'])]);
    config(['app.version' => 'v1.2.0']);

    expect((new VersionInfo)->latest())->toBe('v1.0.0')
        ->and((new VersionInfo)->latest())->toBe('v1.0.0');

    Http::assertSentCount(1);
});

test('an upgraded build checks again', function () {
    Http::fake(['api.github.com/*' => Http::sequence()
        ->push(['tag_name' => 'v1.1.7'])
        ->push(['tag_name' => 'v1.2.0']),
    ]);
    config(['app.version' => 'v1.1.7']);
    (new VersionInfo)->latest();

    config(['app.version' => 'v1.2.0']);

    expect((new VersionInfo)->latest())->toBe('v1.2.0');
});
