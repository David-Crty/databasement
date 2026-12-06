<?php

use App\Models\User;

test('a cron expression is described in words, an invalid one as null', function () {
    $this->actingAs(User::factory()->withAbilities([])->create())
        ->getJson(route('cron-description.show', ['expression' => '0 */3 * * *']))
        ->assertOk()
        ->assertExactJson(['description' => 'Once every 3 hours']);

    $this->getJson(route('cron-description.show', ['expression' => 'not a cron']))
        ->assertExactJson(['description' => null]);

    $this->getJson(route('cron-description.show', ['expression' => '*/0 * * * *']))
        ->assertExactJson(['description' => null]);
});
