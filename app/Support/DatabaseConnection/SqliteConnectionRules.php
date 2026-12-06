<?php

namespace App\Support\DatabaseConnection;

/**
 * SQLite has no host/port/credentials — databases are file paths collected on
 * the backup cards. The connection test only validates the SSH tunnel fields
 * (when enabled) for remote-file access; the path requirement itself is
 * enforced generically for path-identified types by the test request.
 */
class SqliteConnectionRules extends ConnectionRules
{
    public function rules(ConnectionInput $input): array
    {
        return [];
    }

    public function testConnectionRules(ConnectionInput $input, array $sshRules): array
    {
        return $input->sshEnabled ? $sshRules : [];
    }
}
