<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\ShowCronDescriptionRequest;
use App\Support\Formatters;
use Cron\CronExpression;
use Illuminate\Http\JsonResponse;

class CronDescriptionController extends Controller
{
    /**
     * The expression in words, or null when it is not a valid cron expression.
     */
    public function show(ShowCronDescriptionRequest $request): JsonResponse
    {
        $expression = $request->expression();
        $description = CronExpression::isValidExpression($expression) ? Formatters::cronTranslation($expression) : '';

        return response()->json(['description' => $description !== '' ? $description : null]);
    }
}
