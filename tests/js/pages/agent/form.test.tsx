import { act, screen, within } from '@testing-library/react';
import { router } from '@inertiajs/react';

import { props as createProps, shared } from '@tests/fixtures/agent/create/default';
import { props as editProps } from '@tests/fixtures/agent/edit/default';
import { lastVisit, renderPage } from '@tests/render-page';
import AgentCreate from '@/pages/agent/create';
import AgentEdit from '@/pages/agent/edit';

vi.mock('copy-to-clipboard', () => ({ default: vi.fn(() => Promise.resolve(true)) }));

describe('agent form', () => {
    it('creates an agent', async () => {
        const { user, visit } = renderPage(AgentCreate, { props: createProps, shared, url: '/agents/create' });

        await user.type(screen.getByRole('textbox', { name: 'Agent Name' }), 'Edge');
        await user.click(screen.getByRole('button', { name: 'Create Agent' }));

        expect(lastVisit(visit)).toEqual({ url: '/agents', method: 'post', data: { name: 'Edge' } });
    });

    it('renames an agent', async () => {
        const { user, visit } = renderPage(AgentEdit, { props: editProps, shared, url: `/agents/${editProps.agent.id}/edit` });

        const name = screen.getByRole('textbox', { name: 'Agent Name' });
        expect(name).toHaveValue('Old Name');
        await user.clear(name);
        await user.type(name, 'New Name');
        await user.click(screen.getByRole('button', { name: 'Update Agent' }));

        expect(lastVisit(visit)).toEqual({ url: `/agents/${editProps.agent.id}`, method: 'put', data: { name: 'New Name' } });
    });

    it('regenerates the token after confirming, then shows the new one', async () => {
        const { user, visit } = renderPage(AgentEdit, { props: editProps, shared, url: `/agents/${editProps.agent.id}/edit` });

        await user.click(screen.getByRole('button', { name: 'Regenerate Token' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Regenerate' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/agents/${editProps.agent.id}/token`, method: 'post' }));

        act(() =>
            router.flash('agentToken', {
                token: '2|new',
                envVars: 'DATABASEMENT_AGENT_TOKEN=2|new',
                dockerCompose: 'services:',
                helm: 'helm',
                docker: 'docker',
            }),
        );

        expect(screen.getByRole('textbox', { name: 'Set these in your agent environment' })).toHaveValue('DATABASEMENT_AGENT_TOKEN=2|new');
    });
});
