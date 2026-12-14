<?php

namespace App\Support\DatabaseConnection;

use App\Enums\DatabaseType;
use App\Rules\MaxBytes;
use Illuminate\Validation\Rule;

class PostgresConnectionRules extends ClientServerConnectionRules
{
    public function rules(ConnectionInput $input): array
    {
        return array_merge(parent::rules($input), [
            'ssl_enabled' => 'boolean',
            'connection_database' => ['nullable', 'string', new MaxBytes(63), 'regex:'.DatabaseType::IDENTIFIER_PATTERN],
            'dump_format' => ['nullable', 'string', Rule::in(['plain', 'custom'])],
            'dump_privileges' => 'boolean',
        ]);
    }

    public function extraConfig(ConnectionInput $input): array
    {
        $extra = $input->sslEnabled ? ['ssl_enabled' => true] : [];

        $connectionDatabase = trim($input->connectionDatabase);

        if ($connectionDatabase !== '') {
            $extra['connection_database'] = $connectionDatabase;
        }

        return $extra;
    }

    public function dumpPreviewConfig(ConnectionInput $input, ?string $serverVersion): array
    {
        return [
            'dump_format' => $input->dumpFormat,
            'dump_privileges' => $input->dumpPrivileges,
            'ssl_enabled' => $input->sslEnabled,
        ];
    }
}
