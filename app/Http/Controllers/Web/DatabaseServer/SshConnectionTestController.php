<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\CreateSshConnectionTestRequest;
use App\Services\SshTunnelService;
use Illuminate\Http\JsonResponse;

class SshConnectionTestController extends Controller
{
    public function store(CreateSshConnectionTestRequest $request, SshTunnelService $tunnels): JsonResponse
    {
        $result = $tunnels->testConnection($request->sshConfigForTest());

        return response()->json([
            'success' => $result['success'],
            'message' => $result['message'],
        ]);
    }
}
