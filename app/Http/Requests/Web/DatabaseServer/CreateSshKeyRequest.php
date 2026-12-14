<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Generate an SSH keypair for the form's tunnel. Nothing is stored: the
 * private key goes back into the form, the public key is shown once.
 */
class CreateSshKeyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewForm', DatabaseServer::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['nullable', 'string', 'max:255'],
            'ssh_host' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * The server name, or else the SSH host, that the key's comment names.
     */
    public function serverName(): string
    {
        return $this->string('name')->toString();
    }

    public function sshHost(): string
    {
        return $this->string('ssh_host')->toString();
    }
}
