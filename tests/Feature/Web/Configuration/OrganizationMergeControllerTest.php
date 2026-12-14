<?php

use App\Jobs\MergeOrganizationJob;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\Queue;

beforeEach(fn () => Queue::fake());

test('a super admin queues the merge of an organization into another', function () {
    $source = Organization::factory()->create();
    $destination = Organization::factory()->create();
    $admin = User::factory()->superAdmin()->create();

    $this->actingAs($admin)
        ->post(route('organization-merges.store', $source), ['destination_id' => $destination->id])
        ->assertRedirect()
        ->assertInertiaFlash('toast.message', 'Organization merge queued. It will complete shortly.');

    Queue::assertPushed(MergeOrganizationJob::class, fn (MergeOrganizationJob $job) => $job->sourceId === $source->id
        && $job->destinationId === $destination->id
        && $job->actorUserId === $admin->id);
});

test('the destination must be another existing organization', function (Closure $destination) {
    $source = Organization::factory()->create();

    $this->actingAs(User::factory()->superAdmin()->create())
        ->post(route('organization-merges.store', $source), ['destination_id' => $destination($source)])
        ->assertSessionHasErrors('destination_id');

    Queue::assertNotPushed(MergeOrganizationJob::class);
})->with([
    'itself' => [fn (Organization $source) => $source->id],
    'unknown' => [fn () => '01JUNKNOWNORGANIZATION0000'],
]);

test('the default organization cannot be merged away, nor any by a member', function () {
    $destination = Organization::factory()->create();

    $this->actingAs(User::factory()->superAdmin()->create())
        ->post(route('organization-merges.store', Organization::default()), ['destination_id' => $destination->id])
        ->assertForbidden();

    $this->actingAs(User::factory()->create())
        ->post(route('organization-merges.store', Organization::factory()->create()), ['destination_id' => $destination->id])
        ->assertForbidden();

    Queue::assertNothingPushed();
});
