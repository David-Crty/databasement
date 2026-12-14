<?php

use App\Enums\Ability;
use App\Models\User;

// The ownership option used to be swapped for a bare notice on snapshots dumped
// with ownership and privilege information (#525). No dump carries the
// database's own owner, so the field stays; only its reach narrows.
test('naming an owner previews the statements the restore runs', function (bool $preservesPrivileges, array $statements) {
    $this->actingAs(User::factory()->withAbilities([Ability::OperateRestores->value])->create())
        ->getJson(route('restore-ownership-statements.index', ['database' => 'restored_db', 'owner' => 'webapp', 'preserves_privileges' => (int) $preservesPrivileges]))
        ->assertOk()
        ->assertExactJson(['statements' => $statements]);
})->with([
    'snapshot preserving ownership' => [true, ['ALTER DATABASE "restored_db" OWNER TO "webapp"']],
    'portable snapshot' => [false, ['ALTER DATABASE "restored_db" OWNER TO "webapp"', 'SET ROLE "webapp"']],
]);

test('without an owner there is nothing to preview', function () {
    $this->actingAs(User::factory()->withAbilities([Ability::OperateRestores->value])->create())
        ->getJson(route('restore-ownership-statements.index', ['database' => 'restored_db']))
        ->assertJsonValidationErrors('owner');
});

test('without operate-restores, the preview is forbidden', function () {
    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create())
        ->getJson(route('restore-ownership-statements.index', ['database' => 'restored_db', 'owner' => 'webapp']))
        ->assertForbidden();
});
