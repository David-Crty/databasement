<?php

namespace App\Http\Resources\Web\Configuration;

/**
 * The environment variables the configuration screens show read-only, with
 * their current value.
 */
class EnvironmentVariables
{
    /**
     * @return list<array{env: string, value: string, description: string}>
     */
    public static function application(): array
    {
        return [
            self::row('APP_DEBUG', self::flag(config('app.debug')), __('Enable debug mode. Should be false in production.')),
            self::row('APP_DISPLAY_TIMEZONE', config('app.display_timezone'), __('Timezone used for rendering datetimes in the UI and interpreting scheduled task cron expressions. Storage stays in UTC.')),
            self::row('TRUSTED_PROXIES', config('app.trusted_proxies'), __('IP addresses or CIDR ranges of trusted reverse proxies. Use "*" to trust all.')),
            self::row('TLS_VERIFY', self::flag(config('app.tls_verify')), __('Verify TLS certificates when connecting to OAuth providers and, in agent mode, to the server.')),
            self::row('TLS_CA_BUNDLE', config('app.tls_ca_bundle'), __('PEM file of the CAs trusted for those connections instead of the system CAs, for a private CA or self-signed certificate.')),
        ];
    }

    /**
     * @return list<array{env: string, value: string, description: string}>
     */
    public static function authentication(): array
    {
        $autoCreate = __('Automatically create users on first OAuth login.');
        $perProvider = [];

        foreach (['google' => 'GOOGLE', 'github' => 'GITHUB', 'gitlab' => 'GITLAB'] as $provider => $env) {
            $perProvider[] = self::row(
                "OAUTH_{$env}_AUTO_CREATE_USERS",
                self::flag(config("oauth.providers.{$provider}.auto_create_users") ?? config('oauth.auto_create_users')),
                $autoCreate,
            );
        }

        return [
            self::row('OAUTH_ONLY_MODE', self::flag(config('oauth.only_mode')), __('Hide the password login form and require OAuth/SSO sign-in.')),
            self::row('OAUTH_GOOGLE_ENABLED', self::flag(config('oauth.providers.google.enabled')), __('Enable Google OAuth authentication.')),
            self::row('OAUTH_GITHUB_ENABLED', self::flag(config('oauth.providers.github.enabled')), __('Enable GitHub OAuth authentication.')),
            self::row('OAUTH_GITLAB_ENABLED', self::flag(config('oauth.providers.gitlab.enabled')), __('Enable GitLab OAuth authentication.')),
            self::row('OAUTH_OIDC_ENABLED', self::flag(config('oauth.providers.oidc.enabled')), __('Enable generic OIDC authentication (Keycloak, Authentik, etc.).')),
            self::row('OAUTH_AUTO_CREATE_USERS', self::flag(config('oauth.auto_create_users')), $autoCreate),
            ...$perProvider,
            self::row('OAUTH_DEFAULT_ROLE', config('oauth.default_role'), __('Default role for new OAuth users: viewer, member, or admin.')),
            self::row('OAUTH_DEFAULT_ORGANIZATION_ID', config('oauth.default_organization_id'), __('Organization ID for auto-created OAuth users (defaults to main org).')),
            self::row('OAUTH_AUTO_LINK_BY_EMAIL', self::flag(config('oauth.auto_link_by_email')), __('Link OAuth logins to existing users with matching email.')),
            self::row('OAUTH_OIDC_TRUST_EMAIL_WITHOUT_VERIFIED_CLAIM', self::flag(config('oauth.providers.oidc.trust_email_without_verified_claim')), __('Link OIDC logins by email even when the provider sends no email_verified claim.')),
        ];
    }

    private static function flag(mixed $value): string
    {
        return $value ? 'true' : 'false';
    }

    /**
     * @return array{env: string, value: string, description: string}
     */
    private static function row(string $env, mixed $value, string $description): array
    {
        return ['env' => $env, 'value' => is_scalar($value) && (string) $value !== '' ? (string) $value : '-', 'description' => $description];
    }
}
