<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Exceptions\Backup\EncryptionException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\CreateDatabaseServerConnectionTestRequest;
use App\Services\Backup\Databases\DatabaseProvider;
use Illuminate\Http\JsonResponse;

class DatabaseServerConnectionTestController extends Controller
{
    public function store(CreateDatabaseServerConnectionTestRequest $request, DatabaseProvider $provider): JsonResponse
    {
        try {
            $result = $provider->testConnectionForServer($request->testServer());
        } catch (EncryptionException $e) {
            $result = ['success' => false, 'message' => $e->getMessage(), 'details' => []];
        }

        $details = $result['details'];

        return response()->json([
            'success' => $result['success'],
            'message' => $result['message'],
            'details' => [
                'pingMs' => $details['ping_ms'] ?? null,
                'output' => $details['output'] ?? null,
                'sshTunnel' => (bool) ($details['ssh_tunnel'] ?? false),
                'sftp' => (bool) ($details['sftp'] ?? false),
                'sshHost' => $details['ssh_host'] ?? null,
            ],
        ]);
    }
}
