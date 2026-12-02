<?php

use App\Enums\DatabaseType;
use App\Support\DatabaseConnection\ConnectionRules;

test('every database type resolves connection rules and a connection component of the server form', function () {
    $components = file_get_contents(resource_path('js/components/database-server/connections/index.ts'));

    foreach (DatabaseType::cases() as $type) {
        expect(ConnectionRules::for($type))->toBeInstanceOf(ConnectionRules::class)
            ->and($components)->toContain("    {$type->value}: ");
    }
});
