<?php

namespace App\Http;

use Inertia\Inertia;

/**
 * Feedback for the next Inertia page, shown by the toaster in the React app.
 * Flash data is not kept in the browser history, so a toast shows once.
 */
class Toast
{
    public static function success(string $message, ?string $description = null): void
    {
        self::flash('success', $message, $description);
    }

    public static function info(string $message, ?string $description = null): void
    {
        self::flash('info', $message, $description);
    }

    public static function warning(string $message, ?string $description = null): void
    {
        self::flash('warning', $message, $description);
    }

    public static function error(string $message, ?string $description = null): void
    {
        self::flash('error', $message, $description);
    }

    private static function flash(string $type, string $message, ?string $description): void
    {
        Inertia::flash('toast', [
            'type' => $type,
            'message' => $message,
            'description' => $description,
        ]);
    }
}
