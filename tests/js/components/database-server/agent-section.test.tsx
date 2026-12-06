import { screen } from '@testing-library/react';

import { lastVisit } from '@tests/render-page';

import { createProps, renderCreate } from './render-server-form';

describe('server form: agent', () => {
    it('is offered only when the organization has agents', () => {
        renderCreate({ agents: [] });

        expect(screen.queryByRole('switch', { name: /Use a remote agent/ })).not.toBeInTheDocument();
    });

    it('drops local volumes, which an agent cannot reach, and sends the agent', async () => {
        const local = createProps.volumes.find((volume) => volume.local);
        const remote = createProps.volumes.find((volume) => !volume.local);
        const { user, visit } = renderCreate({ newBackup: { ...createProps.newBackup, volume_ids: [local?.value ?? '', remote?.value ?? ''] } });

        await user.click(screen.getByRole('radio', { name: /MySQL/ }));
        await user.click(screen.getByRole('switch', { name: /Use a remote agent/ }));
        await user.selectOptions(screen.getByRole('combobox', { name: 'Agent' }), 'Office Agent');
        expect(screen.getByText('Never connected')).toBeInTheDocument();

        expect(screen.queryByRole('button', { name: `Remove ${local?.label}` })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: `Remove ${remote?.label}` })).toBeInTheDocument();

        await user.click(screen.getByRole('combobox', { name: 'Storage Volumes' }));
        expect(screen.getByRole('option', { name: /Local Vol \(local\) — not available for remote agents/ })).toHaveAttribute(
            'aria-disabled',
            'true',
        );

        await user.click(screen.getByRole('button', { name: 'Create Database Server' }));
        const { data } = lastVisit(visit);
        expect(data).toEqual(expect.objectContaining({ agent_id: createProps.agents[0]?.value }));
        expect(data).not.toHaveProperty('use_agent');
    });

    it('sends no agent once it is turned off', async () => {
        const { user, visit } = renderCreate();

        await user.click(screen.getByRole('switch', { name: /Use a remote agent/ }));
        await user.selectOptions(screen.getByRole('combobox', { name: 'Agent' }), 'Office Agent');
        await user.click(screen.getByRole('switch', { name: /Use a remote agent/ }));
        await user.click(screen.getByRole('button', { name: 'Create Database Server' }));

        expect(lastVisit(visit).data).toEqual(expect.objectContaining({ agent_id: null }));
    });
});
