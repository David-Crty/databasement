<?php

namespace App\Livewire;

use App\Services\VersionInfo;
use App\Traits\Toast;
use Illuminate\Contracts\View\View;
use Livewire\Attributes\Lazy;
use Livewire\Attributes\Locked;
use Livewire\Component;

#[Lazy]
class VersionStatus extends Component
{
    use Toast;

    public bool $showModal = false;

    public string $dockerComposeCommand = "docker compose pull\ndocker compose up -d";

    public string $helmCommand = "helm repo update\nhelm upgrade databasement databasement/databasement";

    public string $dockerCommand = "docker pull davidcrty/databasement:1\ndocker stop databasement && docker rm databasement\ndocker run -d \\\n  --name databasement \\\n  -p 2226:2226 \\\n  --env-file .env \\\n  -v ./databasement-data:/data \\\n  davidcrty/databasement:1";

    #[Locked]
    public ?string $latestVersion = null;

    #[Locked]
    public ?string $releaseUrl = null;

    #[Locked]
    public ?string $appVersion = null;

    #[Locked]
    public ?string $appCommitHash = null;

    public function mount(VersionInfo $versionInfo): void
    {
        $this->getCurrentVersion($versionInfo);
        $this->latestVersion = $versionInfo->latest();
        $this->releaseUrl = $this->latestVersion ? $versionInfo->releaseUrl($this->latestVersion) : null;
    }

    private function getCurrentVersion(VersionInfo $versionInfo): void
    {
        $this->appVersion = $versionInfo->current();
        $this->appCommitHash = $versionInfo->commitHash();
    }

    public function placeholder(): View
    {
        $this->getCurrentVersion(app(VersionInfo::class));

        return view('livewire.version-status-placeholder');
    }

    public function open(): void
    {
        $this->showModal = true;
    }

    public function render(): View
    {
        return view('livewire.version-status');
    }

    public function isUpToDate(): bool
    {
        return app(VersionInfo::class)->isUpToDate($this->appVersion, $this->latestVersion);
    }
}
