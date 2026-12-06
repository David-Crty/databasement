<?php

namespace App\Enums;

use App\Enums\Concerns\HasSensitiveConfigFields;

enum VolumeType: string
{
    use HasSensitiveConfigFields;

    case LOCAL = 'local';
    case S3 = 's3';
    case SFTP = 'sftp';
    case FTP = 'ftp';
    case AZURE = 'azure';
    case SMB = 'smb';
    case GDRIVE = 'gdrive';

    public function label(): string
    {
        return match ($this) {
            self::LOCAL => 'Local Storage',
            self::S3 => 'Amazon S3',
            self::SFTP => 'SFTP / SSH',
            self::FTP => 'FTP',
            self::AZURE => 'Azure Blob Storage',
            self::SMB => 'Samba / SMB',
            self::GDRIVE => 'Google Drive',
        };
    }

    /**
     * Get the Heroicon name for this volume type.
     */
    public function description(): string
    {
        return match ($this) {
            self::LOCAL => __('Stores backups on a path inside the container. On Docker, mount it as a volume, in both the web and worker containers when they run separately.'),
            self::S3 => __('Works with AWS S3 and any S3-compatible storage (MinIO, DigitalOcean Spaces, Backblaze B2). Leave the keys blank to use the AWS default credential chain.'),
            self::SFTP => __('Stores backups on a remote server over SSH. Only password authentication is supported.'),
            self::FTP => __('Plain FTP sends credentials and data in clear text: enable SSL, or prefer SFTP.'),
            self::AZURE => __('Stores backups in an Azure Blob Storage container, authenticated with the storage account key.'),
            self::SMB => __('Connects natively to a Windows or Samba share over SMB2/SMB3, without mounting anything on the host.'),
            self::GDRIVE => __('These credentials come from your own Google Cloud OAuth app, which must be published or its refresh token expires after 7 days.'),
        };
    }

    /**
     * Heading anchor of this type's section in the volumes user guide.
     */
    public function docsAnchor(): string
    {
        return match ($this) {
            self::LOCAL => 'local-storage',
            self::S3 => 's3-storage',
            self::SFTP => 'sftp-storage',
            self::FTP => 'ftp-storage',
            self::AZURE => 'azure-blob-storage',
            self::SMB => 'samba--smb-storage',
            self::GDRIVE => 'google-drive',
        };
    }

    /**
     * Get the config connector class for this volume type.
     *
     * @return class-string<\App\Support\VolumeConnectors\BaseConfig>
     */
    public function configClass(): string
    {
        return '\\App\\Support\\VolumeConnectors\\'.ucfirst($this->value).'Config';
    }

    /**
     * The validation rules of this type's config, nested under `config`.
     *
     * @return array<string, mixed>
     */
    public function configRules(): array
    {
        return $this->configClass()::requestRules('config');
    }

    /**
     * The field defaults of a new volume of this type.
     *
     * @return array<string, mixed>
     */
    public function defaultConfig(): array
    {
        return $this->configClass()::defaultConfig();
    }

    /**
     * Fields that should be encrypted when storing in the database.
     *
     * @return string[]
     */
    public function sensitiveFields(): array
    {
        return match ($this) {
            self::LOCAL => [],
            self::S3 => ['secret_access_key'],
            self::SFTP, self::FTP, self::SMB => ['password'],
            self::AZURE => ['account_key'],
            self::GDRIVE => ['client_secret', 'refresh_token'],
        };
    }

    /**
     * Fields that authenticate to the storage rather than locate it, so they
     * stay editable once snapshots depend on the volume.
     *
     * A Google Drive client ID stays locked: the `drive.file` scope only shows
     * a client the files it created itself.
     *
     * @return string[]
     */
    public function credentialFields(): array
    {
        return match ($this) {
            self::S3 => ['access_key_id', ...$this->sensitiveFields()],
            default => $this->sensitiveFields(),
        };
    }

    /**
     * Fields that say where the credentials are sent. A secret left blank
     * keeps its stored value only while these are unchanged.
     *
     * @return string[]
     */
    public function destinationFields(): array
    {
        return match ($this) {
            self::SFTP, self::FTP => ['host', 'port'],
            self::SMB => ['host'],
            self::S3 => ['custom_endpoint', 'sts_endpoint'],
            self::AZURE => ['account_name', 'endpoint_suffix', 'endpoint'],
            self::LOCAL, self::GDRIVE => [],
        };
    }

    /**
     * Whether the config sends the credentials somewhere other than the
     * stored config does.
     *
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $stored
     */
    public function changesDestination(array $config, array $stored): bool
    {
        $normalize = fn (mixed $value): string => is_scalar($value) ? (string) $value : '';

        foreach ($this->destinationFields() as $field) {
            if ($normalize($config[$field] ?? null) !== $normalize($stored[$field] ?? null)) {
                return true;
            }
        }

        return false;
    }

    /**
     * The config rules for editing a volume: a sensitive field may be left
     * blank to keep its stored value, unless the destination changes.
     *
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $stored
     * @return array<string, mixed>
     */
    public function updateConfigRules(array $config, array $stored): array
    {
        $rules = $this->configRules();

        return $this->changesDestination($config, $stored) ? $rules : $this->makeRulesOptionalForSensitiveFields($rules);
    }

    /**
     * Make validation rules optional for sensitive fields during update.
     *
     * @param  array<string, mixed>  $rules
     * @return array<string, mixed>
     */
    public function makeRulesOptionalForSensitiveFields(array $rules): array
    {
        foreach ($this->sensitiveFields() as $field) {
            $ruleKey = "config.{$field}";
            if (isset($rules[$ruleKey]) && is_array($rules[$ruleKey])) {
                $rules[$ruleKey] = [
                    'nullable',
                    ...array_filter($rules[$ruleKey], fn (mixed $rule): bool => ! is_string($rule) || ($rule !== 'nullable' && ! str_starts_with($rule, 'required'))),
                ];
            }
        }

        return $rules;
    }

    /**
     * Get a summary of the configuration for display in lists/tables.
     * Returns an array of label => value pairs (sensitive fields excluded).
     *
     * @param  array<string, mixed>  $config
     * @return array<string, string>
     */
    public function configSummary(array $config): array
    {
        return match ($this) {
            self::LOCAL => [
                'Path' => $config['path'] ?? '',
            ],
            self::S3 => array_filter([
                'Bucket' => $config['bucket'] ?? '',
                'Region' => $config['region'] ?? null,
                'Prefix' => $config['prefix'] ?? null,
            ]),
            self::SFTP => [
                'Host' => $this->formatHostPort($config, 22),
                'User' => $config['username'] ?? '',
                'Root' => $config['root'] ?? '/',
            ],
            self::FTP => array_filter([
                'Host' => $this->formatHostPort($config, 21),
                'User' => $config['username'] ?? '',
                'Root' => $config['root'] ?? '/',
                'SSL' => ! empty($config['ssl']) ? 'Yes' : null,
            ]),
            self::AZURE => array_filter([
                'Account' => $config['account_name'] ?? '',
                'Container' => $config['container'] ?? '',
                'Prefix' => $config['prefix'] ?? null,
            ]),
            self::SMB => array_filter([
                'Host' => $config['host'] ?? '',
                'Share' => $config['share'] ?? '',
                'User' => $config['username'] ?? '',
                'Domain' => $config['domain'] ?? null,
                'Root' => $config['root'] ?? '/',
            ]),
            self::GDRIVE => array_filter([
                'Client ID' => $config['client_id'] ?? '',
                'Folder ID' => $config['folder_id'] ?? null,
            ]),
        };
    }

    /**
     * @param  array<string, mixed>  $config
     */
    private function formatHostPort(array $config, int $defaultPort): string
    {
        $host = $config['host'] ?? '';
        $port = $config['port'] ?? $defaultPort;

        return $port === $defaultPort ? $host : "{$host}:{$port}";
    }
}
