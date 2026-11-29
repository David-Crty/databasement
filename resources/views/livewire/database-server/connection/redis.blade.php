@props(['form', 'isEdit' => false])

@include('livewire.database-server.connection._client-server-fields', ['form' => $form, 'isEdit' => $isEdit])

<x-checkbox
    wire:model.live="form.ssl_enabled"
    :label="__('Use TLS')"
    :hint="__('Required for servers that only accept TLS connections, such as Amazon ElastiCache or Redis Cloud. The server certificate is not verified, and client certificates are not supported.')"
/>
