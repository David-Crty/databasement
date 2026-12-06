<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * The running build's version and the latest release published on GitHub.
 */
class VersionInfo
{
    public const CACHE_KEY = 'github_latest_release';

    /**
     * The build's version tag, always prefixed with "v".
     */
    public function current(): ?string
    {
        $version = config('app.version');

        if (! is_string($version) || $version === '') {
            return null;
        }

        return str_starts_with($version, 'v') ? $version : 'v'.$version;
    }

    public function commitHash(): ?string
    {
        $hash = config('app.commit_hash');

        if (is_string($hash) && $hash !== '') {
            return substr($hash, 0, 7);
        }

        return $this->gitShortHash();
    }

    /**
     * The latest release tag, cached for a day, failures included, so GitHub is
     * asked at most once a day.
     */
    public function latest(): ?string
    {
        $cached = Cache::get(self::CACHE_KEY);
        $current = $this->current();

        if (is_string($cached)) {
            $cachedVersion = $cached === '' ? null : $cached;

            $staleAfterUpgrade = $cachedVersion && $current
                && version_compare(ltrim($current, 'v'), ltrim($cachedVersion, 'v'), '>');

            if (! $staleAfterUpgrade) {
                return $cachedVersion;
            }

            Cache::forget(self::CACHE_KEY);
        }

        $latest = null;

        try {
            $response = Http::timeout(3)->get($this->githubApiUrl());

            if ($response->successful()) {
                $tag = $response->json('tag_name');
                $latest = is_string($tag) && $tag !== '' ? $tag : null;
            }
        } catch (\Throwable) {
            // GitHub being unreachable is not worth an error.
        }

        Cache::put(self::CACHE_KEY, $latest ?? '', now()->addDay());

        return $latest;
    }

    public function isUpToDate(?string $current, ?string $latest): bool
    {
        if (! $current || ! $latest) {
            return false;
        }

        return version_compare(ltrim($current, 'v'), ltrim($latest, 'v'), '>=');
    }

    public function releaseUrl(string $tag): string
    {
        return config('app.github_repo').'/releases/tag/'.$tag;
    }

    /**
     * @return array{current: ?string, commitHash: ?string, latest: ?string, releaseUrl: ?string, upToDate: bool}
     */
    public function toArray(): array
    {
        $current = $this->current();
        $latest = $this->latest();

        return [
            'current' => $current,
            'commitHash' => $this->commitHash(),
            'latest' => $latest,
            'releaseUrl' => $latest ? $this->releaseUrl($latest) : null,
            'upToDate' => $this->isUpToDate($current, $latest),
        ];
    }

    protected function gitShortHash(): ?string
    {
        $output = [];
        $exitCode = 0;
        exec('git -C '.escapeshellarg(base_path()).' rev-parse --short HEAD 2>/dev/null', $output, $exitCode);

        return $exitCode === 0 && ! empty($output[0]) ? trim($output[0]) : null;
    }

    private function githubApiUrl(): string
    {
        $path = trim(str_replace('https://github.com/', '', (string) config('app.github_repo')), '/');

        return "https://api.github.com/repos/{$path}/releases/latest";
    }
}
