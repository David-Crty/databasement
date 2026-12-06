<?php

namespace App\Http\Requests\Web\Configuration\Concerns;

use Closure;
use Cron\CronExpression;

trait ValidatesCronExpressions
{
    protected function cronRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if (! is_string($value) || ! CronExpression::isValidExpression($value)) {
                $fail(__('Invalid cron expression.'));
            }
        };
    }
}
