<?php

namespace App\Http\Requests\Web\DatabaseServer\Concerns;

use App\Models\DatabaseServer;

/**
 * Where saving the edit form leads: back to the page the user came from
 * (the server's page, the list), never to another site or to the form.
 */
trait ReturnsToPreviousPage
{
    protected function safeReturnUrl(?string $url, DatabaseServer $server): string
    {
        $fallback = route('database-servers.index');
        $appRoot = $this->getSchemeAndHttpHost();

        if ($url === null || (! str_starts_with($url, $appRoot.'/') && $url !== $appRoot)) {
            return $fallback;
        }

        if (strtok($url, '?#') === route('database-servers.edit', $server)) {
            return $fallback;
        }

        return $url;
    }
}
