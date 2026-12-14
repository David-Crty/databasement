import type { HttpRequestConfig } from '@inertiajs/core';

import { props as createProps, shared } from '@tests/fixtures/database-server/create/default';
import { props as editProps } from '@tests/fixtures/database-server/edit/default';
import { fakeHttp } from '@tests/fake-http';
import { renderPage } from '@tests/render-page';
import DatabaseServerCreate, { type Props as CreateProps } from '@/pages/database-server/create';
import DatabaseServerEdit, { type Props as EditProps } from '@/pages/database-server/edit';

export { createProps, editProps, shared };

type Answer = { status?: number; body: unknown };

/**
 * Answer the form's JSON calls by endpoint (`database-discoveries`,
 * `ssh-keys`...). An endpoint not listed answers an empty success.
 */
export function answerJson(answers: Record<string, Answer | ((config: HttpRequestConfig) => Answer | Promise<Answer>)>) {
    return fakeHttp((config) => {
        const [, answer] = Object.entries(answers).find(([endpoint]) => String(config.url).includes(endpoint)) ?? [];

        if (answer === undefined) {
            return { body: { databases: [], command: '' } };
        }

        return typeof answer === 'function' ? answer(config) : answer;
    });
}

export function renderCreate(props: Partial<CreateProps> = {}) {
    return renderPage(DatabaseServerCreate, { props: { ...createProps, ...props }, shared, url: '/database-servers/create' });
}

export function renderEdit(props: Partial<EditProps> = {}) {
    const merged = { ...editProps, ...props };

    return renderPage(DatabaseServerEdit, { props: merged, shared, url: `/database-servers/${merged.server.id}/edit` });
}
