<?php

use App\Models\User;
use App\Services\CurrentOrganization;
use Illuminate\Support\Facades\DB;

test('role assignments attach to bigint users scoped by the ULID organization', function () {
    $org = app(CurrentOrganization::class)->model();
    $user = User::factory()->create();

    expect($user->getKey())->toBeInt()
        ->and(strlen($org->id))->toBe(26);

    $assignment = DB::table('assigned_roles')
        ->where('entity_id', $user->getKey())
        ->where('scope', $org->id)
        ->first();

    expect($assignment)->not->toBeNull()
        ->and($user->roleNamesIn($org))->toContain('viewer');
});
