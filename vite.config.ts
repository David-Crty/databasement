import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';

// PHP runs in Docker while npm runs on the host, so Wayfinder generation goes
// through the container: the Makefile passes its own artisan command (which
// also handles worktrees). The Docker image and the CI front-end job get the
// generated files from a PHP stage and set SKIP_WAYFINDER.
const artisan = process.env.PHP_ARTISAN ?? 'docker compose exec --user application -T app php artisan';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.js', 'resources/js/app.tsx', 'resources/css/adminer.css'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
        ...(process.env.SKIP_WAYFINDER
            ? []
            : [wayfinder({ command: `${artisan} wayfinder:generate`, formVariants: true })]),
    ],
    resolve: {
        alias: {
            '@': '/resources/js',
        },
    },
    server: {
        cors: true,
    },
});
