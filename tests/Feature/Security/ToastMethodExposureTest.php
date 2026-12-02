<?php

use App\Livewire\VersionStatus;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Livewire\Exceptions\MethodNotFoundException;
use Livewire\Livewire;

test('toast helpers are not part of a component public API', function (string $method) {
    Http::fake(['api.github.com/*' => Http::response(['tag_name' => 'v1.0.0'])]);
    Livewire::withoutLazyLoading();

    $component = Livewire::actingAs(User::factory()->create())->test(VersionStatus::class);

    expect(fn () => $component->call($method, 'title', 'description'))
        ->toThrow(MethodNotFoundException::class);
})->with(['toast', 'success', 'warning', 'error', 'info']);
