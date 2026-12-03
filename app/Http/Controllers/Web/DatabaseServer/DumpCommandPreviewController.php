<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\CreateDumpCommandPreviewRequest;
use App\Support\DatabaseConnection\DumpCommandPreview;
use Illuminate\Http\JsonResponse;

class DumpCommandPreviewController extends Controller
{
    public function store(CreateDumpCommandPreviewRequest $request, DumpCommandPreview $preview): JsonResponse
    {
        return response()->json([
            'command' => $preview->for($request->connectionInput(), $request->testServer(...), $request->connectionKey()),
        ]);
    }
}
