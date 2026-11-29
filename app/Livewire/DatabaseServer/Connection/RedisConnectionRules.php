<?php

namespace App\Livewire\DatabaseServer\Connection;

use App\Livewire\DatabaseServer\Form;
use App\Rules\SafeHost;

/**
 * Redis servers may run without AUTH, so credentials are optional and the
 * connection test only needs a reachable host/port.
 */
class RedisConnectionRules extends ClientServerConnectionRules
{
    public function rules(Form $form): array
    {
        return array_merge(parent::rules($form), [
            'username' => 'nullable|string|max:255',
        ]);
    }

    public function extraConfig(Form $form): array
    {
        return $form->ssl_enabled ? ['ssl_enabled' => true] : [];
    }

    public function dumpPreviewConfig(Form $form): array
    {
        return ['ssl_enabled' => $form->ssl_enabled];
    }

    public function testConnectionRules(Form $form): array
    {
        return [
            'host' => ['required', 'string', 'max:255', new SafeHost],
            'port' => 'required|integer|min:1|max:65535',
        ];
    }
}
