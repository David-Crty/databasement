<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, viewport-fit=cover">
    <title inertia>{{ config('app.name') }}</title>
    <link rel="icon" href="{{ asset('favicon.svg') }}" type="image/svg+xml">
    <link rel="apple-touch-icon" sizes="180x180" href="{{ asset('apple-touch-icon.png') }}">
    <meta name="theme-legacy" content="{{ request()->cookie('theme', '') }}">
    <script>
        function safeGetItem(key) {
            try { return localStorage.getItem(key); } catch (e) { return null; }
        }
        function safeSetItem(key, value) {
            try { localStorage.setItem(key, value); } catch (e) {}
        }

        function getTheme() {
            var legacy = document.querySelector('meta[name="theme-legacy"]');
            if (legacy && legacy.content && !safeGetItem('theme')) {
                safeSetItem('theme', legacy.content);
            }
            return safeGetItem('theme') ||
                (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
        }

        function applyTheme() {
            document.documentElement.setAttribute('data-theme', getTheme());
        }

        applyTheme();
    </script>
    {!! config('app.analytics_snippet') !!}
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx'])
</head>
<body class="min-h-screen font-sans antialiased bg-base-200">
    @inertia
</body>
</html>
