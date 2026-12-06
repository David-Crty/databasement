import { screen, within } from '@testing-library/react';

import { props as viewer, shared } from '@tests/fixtures/agent/index/default';
import { props as manager } from '@tests/fixtures/agent/index/manager';
import { lastVisit, renderPage } from '@tests/render-page';
import AgentIndex from '@/pages/agent/index';
import type { AgentInstallCommands } from '@/types';

vi.mock('copy-to-clipboard', () => ({ default: vi.fn(() => Promise.resolve(true)) }));

const table = () => within(screen.getByRole('table'));

const install: AgentInstallCommands = {
    token: '1|agent-secret',
    envVars: 'DATABASEMENT_AGENT_TOKEN=1|agent-secret',
    dockerCompose: 'services:\n  databasement-agent:',
    helm: 'helm install databasement-agent',
    docker: 'docker run -d',
};

describe('agents index', () => {
    it("shows each agent's status, version and servers", () => {
        renderPage(AgentIndex, { props: viewer, shared, url: '/agents' });

        expect(table().getByText('Online')).toBeInTheDocument();
        expect(table().getByText('Never connected')).toBeInTheDocument();
        expect(table().getByText('v1.8.2')).toBeInTheDocument();
        expect(table().getByText('Server runs v1.9.0')).toBeInTheDocument();
        expect(table().getByText('Never')).toBeInTheDocument();
    });

    it('offers add, edit and delete only to who may', () => {
        const { unmount } = renderPage(AgentIndex, { props: viewer, shared, url: '/agents' });
        expect(screen.queryByRole('link', { name: 'Add Agent' })).not.toBeInTheDocument();
        expect(table().queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
        unmount();

        renderPage(AgentIndex, { props: manager, shared, url: '/agents' });
        expect(screen.getByRole('link', { name: 'Add Agent' })).toHaveAttribute('href', '/agents/create');
        expect(table().getByRole('link', { name: 'Edit' })).toHaveAttribute('href', `/agents/${manager.agents.data[0]!.id}/edit`);
        expect(table().getByText('v1.9.3')).toBeInTheDocument();
    });

    it('explains an empty list, differently when searching', () => {
        const empty = { ...manager, agents: { ...manager.agents, data: [] } };

        const { unmount } = renderPage(AgentIndex, { props: empty, shared, url: '/agents' });
        expect(screen.getByRole('link', { name: 'Create your first one.' })).toBeInTheDocument();
        unmount();

        renderPage(AgentIndex, { props: { ...empty, filters: { ...empty.filters, values: { search: 'zzz' } } }, shared, url: '/agents' });
        expect(screen.getByText('No agents found matching your search.')).toBeInTheDocument();
    });

    it('warns about the servers unlinked by a deletion', async () => {
        const agent = { ...manager.agents.data[0]!, serverCount: 2 };
        const { user, visit } = renderPage(AgentIndex, {
            props: { ...manager, agents: { ...manager.agents, data: [agent] } },
            shared,
            url: '/agents',
        });

        await user.click(table().getByRole('button', { name: 'Delete' }));
        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByText('2 database servers are assigned to this agent and will be unlinked.')).toBeInTheDocument();
        await user.click(dialog.getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/agents/${agent.id}`, method: 'delete' }));
    });

    it("shows a new agent's token and install snippets once", async () => {
        const { user } = renderPage(AgentIndex, { props: manager, shared, url: '/agents', flash: { agentToken: install } });

        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByRole('textbox', { name: 'Set these in your agent environment' })).toHaveValue(install.envVars);
        expect(dialog.getByRole('tab', { name: /Docker Compose/ })).toHaveAttribute('aria-selected', 'true');
        expect(dialog.getByRole('tabpanel')).toHaveTextContent(install.dockerCompose.split('\n')[0]!);

        await user.click(dialog.getByRole('tab', { name: /Helm/ }));
        expect(dialog.getByRole('textbox', { name: 'Install the chart with only this agent' })).toHaveValue(install.helm);
        await user.click(dialog.getByRole('tab', { name: /^Docker$/ }));
        expect(dialog.getByRole('textbox', { name: 'Run the agent as a Docker container' })).toHaveValue(install.docker);

        await user.click(dialog.getByRole('button', { name: 'Done' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
