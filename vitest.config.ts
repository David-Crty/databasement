import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@tests': '/tests/js',
            '@': '/resources/js',
        },
    },
    test: {
        environment: 'jsdom',
        globals: true,
        include: ['tests/js/**/*.test.{ts,tsx}'],
        setupFiles: ['tests/js/setup.ts'],
        css: false,
        coverage: {
            provider: 'v8',
            include: ['resources/js/**/*.{ts,tsx}'],
            exclude: ['resources/js/actions/**', 'resources/js/routes/**', 'resources/js/wayfinder/**', 'resources/js/types/**', 'resources/js/app.tsx'],
            reporter: ['text-summary', 'lcov'],
            // Set from the first ported domain; only ever raise these.
            thresholds: { statements: 79, branches: 75, functions: 76, lines: 79 },
            reportsDirectory: 'coverage/js',
        },
    },
});
