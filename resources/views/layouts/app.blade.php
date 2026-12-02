<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, viewport-fit=cover">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ isset($title) ? __($title).' - '.config('app.name') : config('app.name') }}</title>
    <link rel="icon" href="{{ asset('favicon.svg') }}" type="image/svg+xml">
    <link rel="apple-touch-icon" sizes="180x180" href="{{ asset('apple-touch-icon.png') }}/">
    @include('layouts._theme-init')
    {!! config('app.analytics_snippet') !!}
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-screen font-sans antialiased bg-base-200">

{{-- NAVBAR mobile only --}}
<x-nav sticky class="lg:hidden">
    <x-slot:brand>
        <x-app-brand />
    </x-slot:brand>
    <x-slot:actions>
        <label for="main-drawer" class="lg:hidden me-3">
            <x-icon name="o-bars-3" class="cursor-pointer" />
        </label>
    </x-slot:actions>
</x-nav>

{{-- MAIN --}}
<x-main>
    {{-- SIDEBAR --}}
    <x-slot:sidebar drawer="main-drawer" collapsible class="bg-base-100 lg:bg-inherit">
        <div class="flex flex-col h-full">
            {{-- BRAND --}}
            <x-app-brand class="px-5 pt-4" />

            {{-- ORG SWITCHER --}}
            @if($user = auth()->user())
                @php
                    $organizations = $user->isSuperAdmin()
                        ? \App\Models\Organization::orderByDesc('is_default')->orderBy('name')->get(['id', 'name'])
                        : $user->organizations()->orderByDesc('organizations.is_default')->orderBy('organizations.name')->get(['organizations.id', 'organizations.name']);
                    $currentOrgId = app(\App\Services\CurrentOrganization::class)->id();
                @endphp
                @if($user->isSuperAdmin() || $organizations->count() > 1)
                    <div class="px-4 pt-3">
                        <form method="POST" action="{{ route('current-organization.update') }}" class="hidden-when-collapsed">
                            @csrf
                            @method('PUT')
                            <label class="select select-sm w-full">
                                <x-icon name="o-building-office" class="w-4 h-4 opacity-60" />
                                <select name="organization_id" onchange="this.form.submit()" aria-label="{{ $organizations->firstWhere('id', $currentOrgId)?->name }}">
                                    @foreach($organizations as $organization)
                                        <option value="{{ $organization->id }}" @selected($organization->id === $currentOrgId)>{{ $organization->name }}</option>
                                    @endforeach
                                </select>
                            </label>
                        </form>
                        <div class="display-when-collapsed hidden">
                            <x-button
                                icon="o-building-office"
                                class="btn-ghost btn-sm btn-square"
                                :tooltip-right="$organizations->firstWhere('id', $currentOrgId)?->name"
                                x-data
                                @click="$dispatch('menu-sub-clicked')"
                            />
                        </div>
                    </div>
                @endif
            @endif

            {{-- MAIN MENU --}}
            <x-menu activate-by-route class="flex-1">
                <x-menu-separator />
                <x-menu-item title="{{ __('Dashboard') }}" icon="o-home" link="{{ route('dashboard') }}" wire:navigate />
                <x-menu-item title="{{ __('Database Servers') }}" icon="o-server-stack" link="{{ route('database-servers.index') }}" wire:navigate />
                <livewire:menu.snapshots-menu-item />
                <livewire:menu.restores-menu-item />
                <x-menu-item title="{{ __('Volumes') }}" icon="o-circle-stack" link="{{ route('volumes.index') }}" no-wire-navigate="true" />
                @can('viewAny', \App\Models\User::class)
                    <x-menu-item title="{{ __('Users') }}" icon="o-users" link="{{ route('users.index') }}" wire:navigate />
                @endcan
                <livewire:menu.agents-menu-item />
                <x-menu-separator />
                <x-menu-item :title="__('Configuration')" icon="o-cog-6-tooth" :link="route('configuration.application')" wire:navigate />
                <x-menu-item :title="__('Changelog')" icon="o-newspaper" :link="route('changelog')" no-wire-navigate="true" />
                <x-menu-item title="{{ __('API Docs') }}" no-wire-navigate="true" icon="o-document-text" link="{{ route('scramble.docs.ui') }}" />
                <x-menu-item title="{{ __('API Tokens') }}" icon="o-key" link="{{ route('api-tokens.index') }}" wire:navigate />
            </x-menu>

            {{-- USER SECTION AT BOTTOM --}}
            @if($user = auth()->user())
                <x-menu activate-by-route class="mt-auto" title="">
                    <x-menu-sub title="{{ $user->name }}"  icon="o-user">
                        <x-menu-item title="{{ __('Preferences') }}" icon="o-paint-brush" link="{{ route('preferences.edit') }}" wire:navigate />
                        @unless($user->isDemo())
                            <x-menu-item title="{{ __('Profile') }}" icon="o-user" link="{{ route('profile.edit') }}" wire:navigate />
                            @unless($user->isOAuth())
                                <x-menu-item title="{{ __('Password') }}" icon="o-key" link="{{ route('user-password.edit') }}" wire:navigate />
                                @if (Laravel\Fortify\Features::canManageTwoFactorAuthentication())
                                    <x-menu-item title="{{ __('Two-Factor Auth') }}" icon="o-shield-check" link="{{ route('two-factor.show') }}" wire:navigate />
                                @endif
                            @endunless
                        @endunless
                        <form method="POST" action="{{ route('logout') }}" class="w-full">
                            @csrf
                            <x-submit-button class="w-full" icon="o-power">
                                {{ __('Logout') }}
                            </x-submit-button>
                        </form>
                    </x-menu-sub>
                </x-menu>
            @endif
        </div>
    </x-slot:sidebar>

    {{-- The `$slot` goes here --}}
    <x-slot:content class="max-md:p-3">
        {{-- Demo mode banner --}}
        @if (config('app.demo_mode') && auth()->user()?->isDemo())
            <x-alert :title="__('You\'re in demo mode. Some data modifications are disabled.')" class="alert-warning mb-4" icon="o-eye" />
        @endif

        {{ $slot }}

        {{-- FOOTER --}}
        @php
            $githubRepo = config('app.github_repo');
            $githubRepoShort = trim(str_replace('https://', '', $githubRepo), '/');
        @endphp
        <footer class="mt-12 py-6 border-t border-base-300">
            <div class="flex flex-col items-center gap-4 text-sm text-base-content/60">
                {{-- Top row: Made by + GitHub --}}
                <div class="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
                    <span>
                        Made with <span class="text-error">&#10084;</span> by
                        <a href="https://crty.dev" target="_blank" rel="noopener" class="link link-hover">David-Crty</a>
                    </span>
                    <a href="{{ $githubRepo }}" target="_blank" rel="noopener" class="link link-hover flex items-center gap-1">
                        <x-bi-github class="w-4 h-4" />
                        {{ $githubRepoShort }}
                    </a>
                </div>
                {{-- Bottom row: Links --}}
                <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                    <a href="https://david-crty.github.io/databasement/" target="_blank" rel="noopener" class="link link-hover">
                        Documentation
                    </a>
                    <a href="{{ route('changelog') }}" class="link link-hover">
                        {{ __('Changelog') }}
                    </a>
                    <a href="{{ $githubRepo }}/issues/new" target="_blank" rel="noopener" class="link link-hover">
                        {{ __('Report an issue') }}
                    </a>
                    <a href="{{ $githubRepo }}/blob/main/LICENSE" target="_blank" rel="noopener" class="link link-hover">
                        MIT License
                    </a>
                    @persist('version-status')
                        <livewire:version-status />
                    @endpersist
                </div>
            </div>
        </footer>
    </x-slot:content>
</x-main>

{{--  TOAST area --}}
<x-toast />
</body>
</html>
