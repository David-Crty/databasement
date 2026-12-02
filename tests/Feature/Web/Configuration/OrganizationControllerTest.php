<?php

use App\Jobs\DeleteOrganizationJob;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\Snapshot;
use App\Models\User;
use App\Services\CurrentOrganization;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

describe('index', function () {
    test('a super admin sees every organization with its resources, and may manage them', function () {
        $other = Organization::factory()->create(['name' => 'Other Tenant']);
        DatabaseServer::factory()->create(['organization_id' => $other->id]);

        $response = $this->actingAs(User::factory()->superAdmin()->create())
            ->get(route('configuration.organizations'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('configuration/organizations')
                ->missing('servers')
                ->where('can', ['create' => true, 'viewServersAcrossOrganizations' => true])
                ->where('organizations.0.isDefault', true)
                ->where('organizations.0.can', ['update' => false, 'delete' => false])
                ->where('organizations.1', [
                    'id' => $other->id,
                    'name' => 'Other Tenant',
                    'isDefault' => false,
                    'usersCount' => 0,
                    'databaseServersCount' => 1,
                    'volumesCount' => 0,
                    'agentsCount' => 0,
                    'can' => ['update' => true, 'delete' => true],
                ])
            );

        exportPageFixture($response);
    });

    test('a member sees only their own organizations, read-only', function () {
        Organization::factory()->create(['name' => 'Secret Tenant']);

        $response = $this->actingAs(User::factory()->create())
            ->get(route('configuration.organizations'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('can', ['create' => false, 'viewServersAcrossOrganizations' => false])
                ->has('organizations', 1)
                ->where('organizations.0.name', Organization::default()->name)
            );

        exportPageFixture($response, 'member');
    });

    test('a super admin loads every organization\'s servers with their latest backup, searched and paged', function () {
        $orgA = Organization::factory()->create(['name' => 'Org A']);
        $serverA = DatabaseServer::factory()->create(['name' => 'Server A', 'database_type' => 'mysql', 'organization_id' => $orgA->id]);
        DatabaseServer::factory()->create(['name' => 'Server B', 'organization_id' => Organization::factory()->create(['name' => 'Org B'])->id]);
        Snapshot::factory()->forServer($serverA)->failed()->create();

        $this->actingAs(User::factory()->superAdmin()->create())
            ->get(route('configuration.organizations'))
            ->assertInertia(fn (Assert $page) => $page->reloadOnly('servers', fn (Assert $reload) => $reload
                ->has('servers.data', 2)
                ->where('servers.data.0.name', 'Server A')
                ->where('servers.data.0.organization', 'Org A')
                ->where('servers.data.0.databaseType', 'mysql')
                ->where('servers.data.0.latestBackupStatus', 'failed')
                ->where('servers.data.1.latestBackupStatus', 'never')
                ->where('servers.data.1.latestBackupAgo', null)
            ));

        $this->get(route('configuration.organizations', ['server_search' => 'Org B']))
            ->assertInertia(fn (Assert $page) => $page->reloadOnly('servers', fn (Assert $reload) => $reload
                ->has('servers.data', 1)
                ->where('servers.data.0.name', 'Server B')
            ));
    });

    test('the servers across organizations are paged by ten', function () {
        DatabaseServer::factory()->count(11)->create(['organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(User::factory()->superAdmin()->create())
            ->get(route('configuration.organizations'))
            ->assertInertia(fn (Assert $page) => $page->reloadOnly('servers', fn (Assert $reload) => $reload
                ->has('servers.data', 10)
                ->where('servers.meta.total', 11)
            ));
    });

    test('a member never receives the servers of other organizations', function () {
        foreignServer();

        $this->actingAs(User::factory()->create())
            ->get(route('configuration.organizations'))
            ->assertInertia(fn (Assert $page) => $page->reloadOnly('servers', fn (Assert $reload) => $reload->where('servers', null)));
    });
});

describe('store', function () {
    test('a super admin creates an organization with a unique name', function () {
        $this->actingAs(User::factory()->superAdmin()->create())
            ->post(route('organizations.store'), ['name' => 'Engineering'])
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Organization created.');

        expect(Organization::where('name', 'Engineering')->exists())->toBeTrue();

        $this->post(route('organizations.store'), ['name' => 'Engineering'])->assertSessionHasErrors('name');
    });

    test('a non-super-admin cannot create an organization', function () {
        $this->actingAs(User::factory()->create())
            ->post(route('organizations.store'), ['name' => 'Engineering'])
            ->assertForbidden();
    });
});

describe('update', function () {
    test('a super admin renames an organization', function () {
        $organization = Organization::factory()->create(['name' => 'Old Name']);

        $this->actingAs(User::factory()->superAdmin()->create())
            ->put(route('organizations.update', $organization), ['name' => 'New Name'])
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Organization updated.');

        expect($organization->fresh()->name)->toBe('New Name');
    });

    test('the default organization keeps its name, and members cannot rename any', function () {
        $this->actingAs(User::factory()->superAdmin()->create())
            ->put(route('organizations.update', Organization::default()), ['name' => 'Renamed'])
            ->assertForbidden();

        $this->actingAs(User::factory()->create())
            ->put(route('organizations.update', Organization::factory()->create()), ['name' => 'Renamed'])
            ->assertForbidden();
    });
});

describe('destroy', function () {
    test('a super admin queues the deletion of an organization, keeping the files when asked', function (bool $keepFiles) {
        Queue::fake();
        $organization = Organization::factory()->create();
        DatabaseServer::factory()->create(['organization_id' => $organization->id]);
        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin)
            ->delete(route('organizations.destroy', $organization), ['keep_files' => $keepFiles])
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Organization deletion queued. It will complete shortly.');

        Queue::assertPushed(DeleteOrganizationJob::class, fn (DeleteOrganizationJob $job) => $job->organizationId === $organization->id
            && $job->keepFiles === $keepFiles
            && $job->actorUserId === $admin->id);
    })->with([false, true]);

    test('deleting the organization being viewed moves to the default one', function () {
        Queue::fake();
        $organization = Organization::factory()->create();
        app(CurrentOrganization::class)->set($organization);

        $this->actingAs(User::factory()->superAdmin()->create())
            ->withCookie(CurrentOrganization::COOKIE_NAME, $organization->id)
            ->delete(route('organizations.destroy', $organization))
            ->assertCookie(CurrentOrganization::COOKIE_NAME, Organization::default()->id);
    });

    test('the default organization cannot be deleted, nor any by a member', function () {
        Queue::fake();

        $this->actingAs(User::factory()->superAdmin()->create())
            ->delete(route('organizations.destroy', Organization::default()))
            ->assertForbidden();

        $this->actingAs(User::factory()->create())
            ->delete(route('organizations.destroy', Organization::factory()->create()))
            ->assertForbidden();

        Queue::assertNothingPushed();
    });
});
