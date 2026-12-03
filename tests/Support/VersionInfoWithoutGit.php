<?php

namespace Tests\Support;

use App\Services\VersionInfo;

class VersionInfoWithoutGit extends VersionInfo
{
    protected function gitShortHash(): ?string
    {
        return null;
    }
}
