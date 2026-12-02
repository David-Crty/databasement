<?php

namespace App\Support\DatabaseConnection;

use App\Rules\SafeHost;

/**
 * Default rules for networked databases that authenticate with
 * host/port/username/password (MySQL, PostgreSQL, MSSQL, Firebird, …).
 */
class ClientServerConnectionRules extends ConnectionRules
{
    public function rules(ConnectionInput $input): array
    {
        return [
            'host' => ['required', 'string', 'max:255', new SafeHost($input->type)],
            'port' => 'required|integer|min:1|max:65535',
            'username' => 'required|string|max:255',
            'password' => 'nullable',
        ];
    }

    public function testConnectionRules(ConnectionInput $input, array $sshRules): array
    {
        // Same fields as the full validation, but a password is required when
        // creating (an existing server can fall back to its stored password).
        return array_merge($this->rules($input), [
            'password' => $input->editing ? 'nullable' : 'required|string|max:255',
        ]);
    }
}
