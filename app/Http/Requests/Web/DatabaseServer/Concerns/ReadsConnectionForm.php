<?php

namespace App\Http\Requests\Web\DatabaseServer\Concerns;

use App\Enums\DatabaseType;
use App\Models\DatabaseServer;
use App\Models\DatabaseServerSshConfig;
use App\Rules\SafeHost;
use App\Rules\SafeUsername;
use App\Support\DatabaseConnection\ConnectionInput;
use App\Support\DatabaseConnection\ConnectionRules;

/**
 * The connection and SSH tunnel fields of the database server form, as the
 * save requests and the form's JSON endpoints (connection test, SSH test,
 * database list, dump preview) read them.
 */
trait ReadsConnectionForm
{
    /**
     * The saved server the form edits, or null on the create page.
     */
    abstract public function databaseServer(): ?DatabaseServer;

    public function databaseType(): ?DatabaseType
    {
        return DatabaseType::tryFrom($this->string('database_type')->toString());
    }

    public function connectionInput(): ConnectionInput
    {
        return ConnectionInput::fromArray($this->all(), editing: $this->databaseServer() !== null);
    }

    public function connectionRules(): ConnectionRules
    {
        return ConnectionRules::for($this->databaseType());
    }

    /**
     * The saved SSH configuration the form's SSH settings apply to: the one
     * picked in "existing" mode, resolved inside the current organization.
     * "Create new" always saves a new configuration, even when the server
     * already has one, since that one may be shared with other servers.
     */
    public function sshConfigToUpdate(): ?DatabaseServerSshConfig
    {
        return once(function (): ?DatabaseServerSshConfig {
            $id = $this->string('ssh_config_id')->toString();

            if ($this->input('ssh_config_mode') !== 'existing' || $id === '') {
                return null;
            }

            return DatabaseServerSshConfig::query()->whereKey($id)->firstOrFail();
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function sshRules(): array
    {
        $authType = $this->input('ssh_auth_type');
        $rules = [
            'ssh_host' => ['required', 'string', 'max:255', new SafeHost],
            'ssh_port' => 'required|integer|min:1|max:65535',
            'ssh_username' => ['required', 'string', 'max:255', new SafeUsername],
            'ssh_auth_type' => 'required|string|in:password,key',
            'ssh_compression' => 'boolean',
        ];

        // A blank credential keeps the stored one, so it may only be left
        // blank when the configuration being updated already holds one for
        // the selected authentication type.
        $stored = $this->sshConfigToUpdate();
        $credentialsOptional = $stored !== null
            && $stored->auth_type === $authType
            && filled($authType === 'password' ? $stored->password : $stored->private_key);
        $credentialRule = $credentialsOptional ? 'nullable|string' : 'required|string';

        if ($authType === 'password') {
            $rules['ssh_password'] = $credentialRule;
        } else {
            $rules['ssh_private_key'] = $credentialRule;
            $rules['ssh_key_passphrase'] = 'nullable|string';
        }

        return $rules;
    }

    /**
     * An unsaved SSH configuration holding the form's values, with the
     * stored secrets of the configuration being updated where they are blank.
     */
    public function sshConfigForTest(): DatabaseServerSshConfig
    {
        $stored = $this->sshConfigToUpdate()?->getDecrypted() ?? [];
        $password = $this->string('ssh_password')->toString();
        $privateKey = $this->string('ssh_private_key')->toString();
        $passphrase = $this->string('ssh_key_passphrase')->toString();

        $config = new DatabaseServerSshConfig;
        $config->host = $this->string('ssh_host')->toString();
        $config->port = $this->integer('ssh_port', 22);
        $config->username = $this->string('ssh_username')->toString();
        $config->auth_type = $this->string('ssh_auth_type', 'password')->toString();
        $config->compression = $this->boolean('ssh_compression');
        $config->password = $password !== '' ? $password : ($stored['password'] ?? null);
        $config->private_key = $privateKey !== '' ? $privateKey : ($stored['private_key'] ?? null);
        // A replacement key is saved without the stored passphrase, so the test must not borrow it
        $config->key_passphrase = $privateKey !== '' || $passphrase !== '' ? $passphrase : ($stored['key_passphrase'] ?? null);

        return $config;
    }
}
