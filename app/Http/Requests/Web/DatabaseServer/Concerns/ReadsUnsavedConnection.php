<?php

namespace App\Http\Requests\Web\DatabaseServer\Concerns;

use App\Enums\DatabaseType;
use App\Exceptions\Backup\EncryptionException;
use App\Models\DatabaseServer;
use Illuminate\Validation\Rule;

/**
 * A JSON call of the database server form about the connection it holds,
 * before it is saved. On the edit page the server is given (`server_id`),
 * so blank secrets are taken from it.
 */
trait ReadsUnsavedConnection
{
    use ReadsConnectionForm;

    public function authorize(): bool
    {
        return $this->user()->can('viewForm', $this->databaseServer() ?? DatabaseServer::class);
    }

    public function databaseServer(): ?DatabaseServer
    {
        return once(function (): ?DatabaseServer {
            $id = $this->string('server_id')->toString();

            return $id !== '' ? DatabaseServer::query()->whereKey($id)->firstOrFail() : null;
        });
    }

    /**
     * The shape of every field the form sends with these calls. The checks
     * a call needs come on top.
     *
     * @return array<string, mixed>
     */
    protected function connectionFieldRules(): array
    {
        return [
            'server_id' => ['nullable', 'string'],
            'database_type' => ['required', Rule::enum(DatabaseType::class)],
            'host' => ['nullable', 'string', 'max:255'],
            'port' => ['nullable', 'integer'],
            'username' => ['nullable', 'string', 'max:255'],
            'password' => ['nullable', 'string'],
            'auth_source' => ['nullable', 'string'],
            'srv_enabled' => ['boolean'],
            'connection_options' => ['nullable', 'string'],
            'ssl_enabled' => ['boolean'],
            'connection_database' => ['nullable', 'string'],
            'dump_format' => ['nullable', 'string'],
            'dump_privileges' => ['boolean'],
            'dump_flags' => ['nullable', 'string', 'max:500'],
            'agent_id' => ['nullable', 'string'],
            'ssh_enabled' => ['boolean'],
            'ssh_config_mode' => ['nullable', 'in:existing,create'],
            'ssh_config_id' => ['nullable', 'string'],
            'ssh_host' => ['nullable', 'string'],
            'ssh_port' => ['nullable', 'integer'],
            'ssh_username' => ['nullable', 'string'],
            'ssh_auth_type' => ['nullable', 'in:password,key'],
            'ssh_compression' => ['boolean'],
            'ssh_password' => ['nullable', 'string'],
            'ssh_private_key' => ['nullable', 'string'],
            'ssh_key_passphrase' => ['nullable', 'string'],
            'database_paths' => ['array'],
            'database_paths.*' => ['nullable', 'string'],
        ];
    }

    /**
     * The file paths entered on the backup configurations, for the types
     * that identify databases by path.
     *
     * @return list<string>
     */
    public function databasePaths(): array
    {
        $paths = array_filter(
            array_map(fn (mixed $path): string => is_string($path) ? trim($path) : '', (array) $this->input('database_paths', [])),
            fn (string $path): bool => $path !== '',
        );

        return array_values(array_unique($paths));
    }

    /**
     * An unsaved server describing the connection the form holds.
     *
     * @throws EncryptionException when the stored password cannot be decrypted
     */
    public function testServer(?int $connectTimeout = null): DatabaseServer
    {
        $input = $this->connectionInput();
        $extraConfig = $this->connectionRules()->extraConfig($input);

        if ($connectTimeout !== null) {
            $extraConfig['connect_timeout'] = $connectTimeout;
        }

        return DatabaseServer::forConnectionTest([
            'database_type' => $input->type?->value,
            'host' => $input->host,
            'port' => $input->port,
            'username' => $input->username,
            'password' => $input->password !== '' ? $input->password : $this->databaseServer()?->getDecryptedPassword(),
            'database_names' => ($input->type?->identifiesDatabasesByPath() ?? false) ? $this->databasePaths() : null,
            'extra_config' => $extraConfig === [] ? null : $extraConfig,
        ], $input->sshEnabled ? $this->sshConfigForTest() : null);
    }
}
