<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * CHANGELOG.md, maintained by the /changelog skill, rendered to HTML. The page
 * styles the Markdown (`.changelog` in app.css) rather than picking it apart.
 */
class Changelog
{
    public static function html(): string
    {
        $path = base_path('CHANGELOG.md');

        if (! is_file($path)) {
            return '';
        }

        return Cache::remember(
            'changelog.html.'.filemtime($path),
            now()->addDay(),
            fn (): string => Str::markdown((string) file_get_contents($path), [
                'html_input' => 'strip',
                'allow_unsafe_links' => false,
            ]),
        );
    }
}
