import { act, screen, waitFor, within } from '@testing-library/react';

import { firstRequest, requestTo, sentJson } from '@tests/fake-http';

import { answerJson, renderCreate, renderEdit } from './render-server-form';

async function pickType(user: ReturnType<typeof renderCreate>['user'], name: RegExp) {
    await user.click(screen.getByRole('radio', { name }));
}

describe('server form: connection', () => {
    it('shows the fields of the chosen type and moves a default port with it', async () => {
        const { user } = renderCreate();

        expect(screen.queryByRole('textbox', { name: 'Host' })).not.toBeInTheDocument();
        await pickType(user, /PostgreSQL/);

        expect(screen.getByRole('spinbutton', { name: 'Port' })).toHaveValue(5432);
        expect(screen.getByRole('textbox', { name: 'Connection database' })).toBeInTheDocument();

        await user.clear(screen.getByRole('spinbutton', { name: 'Port' }));
        await user.type(screen.getByRole('spinbutton', { name: 'Port' }), '6543');
        await pickType(user, /MySQL/);
        expect(screen.getByRole('spinbutton', { name: 'Port' })).toHaveValue(6543);
        expect(screen.getByRole('checkbox', { name: /Use SSL/ })).toBeInTheDocument();
    });

    it('fills the type defaults and hides the port of an SRV MongoDB', async () => {
        const { user } = renderCreate();

        await pickType(user, /MongoDB/);
        expect(screen.getByRole('textbox', { name: 'Authentication Database' })).toHaveValue('admin');
        expect(screen.getByRole('textbox', { name: 'Username' })).not.toBeRequired();

        await user.click(screen.getByRole('checkbox', { name: /Use DNS Seed List/ }));
        expect(screen.queryByRole('spinbutton', { name: 'Port' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('checkbox', { name: /Use DNS Seed List/ }));
        expect(screen.getByRole('spinbutton', { name: 'Port' })).toHaveValue(null);
    });

    it('asks no host for SQLite and offers SFTP access', async () => {
        const { user } = renderCreate();

        await pickType(user, /SQLite/);
        expect(screen.queryByRole('textbox', { name: 'Host' })).not.toBeInTheDocument();
        expect(screen.getByText('Access via SSH (SFTP)')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'e.g., /var/data/database.sqlite' })).toBeInTheDocument();
    });

    it('tests the connection, then unlocks the backups and lists the databases', async () => {
        const request = answerJson({
            'database-server-connection-tests': {
                body: { success: true, message: 'ok', details: { pingMs: 4, output: 'MySQL 8.4', sshTunnel: false, sftp: false, sshHost: null } },
            },
            'database-discoveries': { body: { databases: ['app', 'billing'] } },
        });
        const { user } = renderCreate();

        await pickType(user, /MySQL/);
        await user.type(screen.getByRole('textbox', { name: 'Host' }), 'db.local');
        expect(screen.queryByRole('region', { name: 'Backup Configurations' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Test Connection' }));

        expect(await screen.findByRole('button', { name: 'Connection Verified (4ms)' })).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Backup Configurations' })).toBeInTheDocument();
        expect(firstRequest(request).json).toEqual(expect.objectContaining({ database_type: 'mysql', host: 'db.local', server_id: '' }));
        await waitFor(() => expect(request).toHaveBeenCalledTimes(2));

        await user.click(screen.getByRole('button', { name: 'Show Details' }));
        expect(screen.getByText('MySQL 8.4')).toBeInTheDocument();

        await user.click(screen.getByRole('radio', { name: /^Selected/ }));
        expect(await screen.findByRole('combobox', { name: 'Select Databases' })).toBeInTheDocument();
    });

    it('ignores the outcome of a test started before the type changed', async () => {
        let answer: (value: { body: unknown }) => void = () => undefined;
        answerJson({ 'database-server-connection-tests': () => new Promise((resolve) => (answer = resolve)) });
        const { user } = renderCreate();

        await pickType(user, /MySQL/);
        await user.click(screen.getByRole('button', { name: 'Test Connection' }));
        await pickType(user, /PostgreSQL/);
        await act(async () =>
            answer({ body: { success: true, message: 'ok', details: { pingMs: 4, output: null, sshTunnel: false, sftp: false, sshHost: null } } }),
        );

        expect(screen.getByRole('button', { name: 'Test Connection' })).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Backup Configurations' })).not.toBeInTheDocument();
    });

    it('reports a failed test and the fields it is missing', async () => {
        answerJson({
            'database-server-connection-tests': { status: 422, body: { message: 'Invalid', errors: { host: ['The host field is required.'] } } },
        });
        const { user } = renderCreate();

        await pickType(user, /MySQL/);
        await user.click(screen.getByRole('button', { name: 'Test Connection' }));

        const alert = await screen.findByText('Connection failed');
        expect(within(alert.closest('[role="alert"]') as HTMLElement).getByText('The host field is required.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Host' })).toHaveAttribute('aria-invalid', 'true');
    });

    it('does not test an agent-managed server', async () => {
        const { user } = renderCreate();

        await pickType(user, /MySQL/);
        await user.click(screen.getByRole('switch', { name: /Use a remote agent/ }));
        await user.selectOptions(screen.getByRole('combobox', { name: 'Agent' }), 'Office Agent');

        expect(screen.queryByRole('button', { name: 'Test Connection' })).not.toBeInTheDocument();
        expect(screen.getByText(/Connection testing is not available for agent-managed servers/)).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Backup Configurations' })).toBeInTheDocument();
    });

    it('previews the dump command while its section is open', async () => {
        const request = answerJson({ 'dump-command-previews': { body: { command: 'pg_dump --verbose' } } });
        renderEdit();

        expect(await screen.findByText('pg_dump --verbose')).toBeInTheDocument();
        expect(requestTo(request, 'dump-command-previews').json).toEqual(expect.objectContaining({ dump_flags: '--verbose', password: '' }));
        expect(screen.getByRole('combobox', { name: 'Dump Format' })).toBeInTheDocument();
    });

    it('drops the previewed command when the options no longer validate', async () => {
        answerJson({
            'dump-command-previews': (config) =>
                (sentJson(config) as { dump_flags: string }).dump_flags === '--verbose'
                    ? { body: { command: 'pg_dump --verbose' } }
                    : { status: 422, body: { message: 'Invalid', errors: { dump_flags: ['Too long.'] } } },
        });
        const { user } = renderEdit();

        expect(await screen.findByText('pg_dump --verbose')).toBeInTheDocument();
        await user.type(screen.getByRole('textbox', { name: 'Extra Dump Flags' }), 'x');

        await waitFor(() => expect(screen.queryByText('pg_dump --verbose')).not.toBeInTheDocument());
    });
});
