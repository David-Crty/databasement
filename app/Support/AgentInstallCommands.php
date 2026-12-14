<?php

namespace App\Support;

/**
 * What a new agent token is shown with, once: the environment and the
 * deployment snippets, pinned to this server's version.
 */
class AgentInstallCommands
{
    /**
     * @return array{token: string, envVars: string, dockerCompose: string, helm: string, docker: string}
     */
    public static function for(string $token): array
    {
        $url = config('app.url');
        $version = self::releasedVersion();
        $image = 'davidcrty/databasement:'.($version ? implode('.', array_slice(explode('.', $version), 0, 2)) : '1');
        $chartVersion = $version ? " \\\n  --version {$version}" : '';

        return [
            'token' => $token,
            'envVars' => implode("\n", [
                "DATABASEMENT_URL={$url}",
                "DATABASEMENT_AGENT_TOKEN={$token}",
            ]),
            'dockerCompose' => implode("\n", [
                'services:',
                '  databasement-agent:',
                "    image: {$image}",
                '    restart: unless-stopped',
                '    environment:',
                "      DATABASEMENT_URL: '{$url}'",
                "      DATABASEMENT_AGENT_TOKEN: '{$token}'",
            ]),
            'helm' => implode("\n", [
                'helm repo add databasement https://david-crty.github.io/databasement',
                'helm repo update',
                'helm install databasement-agent databasement/databasement \\',
                '  --set app.enabled=false \\',
                '  --set agents.main.enabled=true \\',
                "  --set agents.main.url='{$url}' \\",
                "  --set agents.main.token.value='{$token}'{$chartVersion}",
            ]),
            'docker' => implode("\n", [
                'docker run -d --restart unless-stopped \\',
                '  --name databasement-agent \\',
                "  -e DATABASEMENT_URL='{$url}' \\",
                "  -e DATABASEMENT_AGENT_TOKEN='{$token}' \\",
                "  {$image}",
            ]),
        ];
    }

    private static function releasedVersion(): ?string
    {
        $version = ltrim((string) config('app.version'), 'v');

        return preg_match('/^\d+\.\d+\.\d+$/', $version) ? $version : null;
    }
}
