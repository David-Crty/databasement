<?php

namespace App\Http\Controllers\Web\Volume;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Volume\CreateVolumeConnectionTestRequest;
use App\Services\VolumeConnectionTester;
use Illuminate\Http\JsonResponse;

class VolumeConnectionTestController extends Controller
{
    public function store(CreateVolumeConnectionTestRequest $request, VolumeConnectionTester $tester): JsonResponse
    {
        $result = $tester->test($request->testVolume());

        return response()->json([
            'success' => $result['success'],
            'message' => $result['message'],
        ]);
    }
}
