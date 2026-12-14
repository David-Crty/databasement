import { CheckIcon } from '@heroicons/react/24/outline';
import { useForm } from '@inertiajs/react';
import type { UrlMethodPair } from '@inertiajs/core';
import type { FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { __ } from '@/lib/i18n';
import { surfaceValidationErrors } from '@/lib/validation-feedback';
import { index } from '@/routes/agents';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export function AgentForm({ action, submitLabel, name = '' }: { action: UrlMethodPair; submitLabel: string; name?: string }) {
    const form = useForm({ name });
    useClearErrorsOnChange(form);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(action, { onError: surfaceValidationErrors });
    };

    return (
        <form onSubmit={submit} className="space-y-6" noValidate>
            <Input
                label={__('Agent Name')}
                placeholder={__('e.g., Production Network Agent')}
                hint={__('A friendly name to identify this agent')}
                required
                value={form.data.name}
                error={form.errors.name}
                onChange={(event) => form.setData('name', event.target.value)}
            />

            <div className="flex flex-col-reverse items-center justify-end gap-3 pt-4 sm:flex-row">
                <Button href={index.url()} className="w-full btn-ghost sm:w-auto" label={__('Cancel')} />
                <Button type="submit" icon={CheckIcon} className="w-full btn-primary sm:w-auto" loading={form.processing} label={submitLabel} />
            </div>
        </form>
    );
}
