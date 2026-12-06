<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\CreateSshKeyRequest;
use App\Services\SshKeyGenerator;
use Illuminate\Http\JsonResponse;

class SshKeyController extends Controller
{
    /**
     * A fresh Ed25519 keypair, named after the server. Nothing is stored.
     */
    public function store(CreateSshKeyRequest $request, SshKeyGenerator $generator): JsonResponse
    {
        $keypair = $generator->generate($generator->buildComment($request->serverName(), $request->sshHost()));

        return response()->json([
            'privateKey' => $keypair['private'],
            'publicKey' => $keypair['public'],
        ]);
    }
}
