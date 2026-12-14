import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    {
        ignores: ['public/**', 'vendor/**', 'node_modules/**', 'docs/**', 'coverage/**', 'resources/js/actions/**', 'resources/js/routes/**', 'resources/js/wayfinder/**', 'tests/js/fixtures/**', 'resources/js/app.js'],
    },
    js.configs.recommended,
    ...tseslint.configs.strict,
    reactHooks.configs.flat['recommended-latest'],
    jsxA11y.flatConfigs.recommended,
    {
        languageOptions: { globals: { ...globals.browser } },
        rules: {
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
        },
    },
    {
        files: ['tests/js/**'],
        rules: {
            // A test fails loudly on a missing element anyway.
            '@typescript-eslint/no-non-null-assertion': 'off',
        },
    },
);
