import { screen } from '@testing-library/react';

import { sentJson } from '@tests/fake-http';

import { answerJson, createProps, renderCreate, renderEdit } from './render-server-form';

describe('server form: SSH tunnel', () => {
    it('fills the fields from a saved configuration, and starts blank for a new one', async () => {
        const { user } = renderCreate();

        await user.click(screen.getByRole('radio', { name: /MySQL/ }));
        await user.click(screen.getByRole('switch', { name: 'Use SSH Tunnel' }));
        await user.click(screen.getByRole('radio', { name: /Use existing/ }));

        expect(screen.getByRole('combobox', { name: 'Select SSH Configuration' })).toHaveValue(createProps.sshConfigs[0]?.value);
        expect(screen.queryByRole('textbox', { name: 'SSH Host' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Edit' }));
        expect(screen.getByRole('textbox', { name: 'SSH Host' })).toHaveValue('bastion.example.com');
        expect(screen.getByLabelText('SSH Password')).toHaveAttribute('placeholder', 'Leave blank to keep current');

        await user.click(screen.getByRole('radio', { name: /Create new/ }));
        expect(screen.getByRole('textbox', { name: 'SSH Host' })).toHaveValue('');
        expect(screen.getByLabelText('SSH Password')).toBeRequired();
    });

    it('generates a keypair and shows its public key once', async () => {
        const request = answerJson({ 'ssh-keys': { body: { privateKey: 'PRIVATE KEY', publicKey: 'ssh-ed25519 AAAA databasement:prod' } } });
        const { user } = renderCreate();

        await user.type(screen.getByRole('textbox', { name: 'Server Name' }), 'Prod');
        await user.click(screen.getByRole('radio', { name: /MySQL/ }));
        await user.click(screen.getByRole('switch', { name: 'Use SSH Tunnel' }));
        await user.click(screen.getByRole('radio', { name: /Create new/ }));
        await user.click(screen.getByRole('radio', { name: /Private Key/ }));
        await user.click(screen.getByRole('button', { name: 'Generate' }));

        expect(await screen.findByDisplayValue('ssh-ed25519 AAAA databasement:prod')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Generated private key (will be saved encrypted)' })).toHaveValue('PRIVATE KEY');
        expect(screen.queryByLabelText('Key Passphrase')).not.toBeInTheDocument();
        expect(sentJson(request.mock.calls[0]?.[0])).toEqual({ name: 'Prod', ssh_host: '' });
    });

    it('tests SSH and says which field is wrong', async () => {
        answerJson({
            'ssh-connection-tests': { status: 422, body: { message: 'Invalid', errors: { ssh_host: ['The ssh host field is required.'] } } },
        });
        const { user } = renderCreate();

        await user.click(screen.getByRole('radio', { name: /MySQL/ }));
        await user.click(screen.getByRole('switch', { name: 'Use SSH Tunnel' }));
        await user.click(screen.getByRole('radio', { name: /Create new/ }));
        await user.click(screen.getByRole('button', { name: 'Test SSH' }));

        expect(await screen.findAllByText('The ssh host field is required.')).not.toHaveLength(0);
        expect(screen.getByRole('textbox', { name: 'SSH Host' })).toHaveAttribute('aria-invalid', 'true');
    });

    it('shows a working tunnel of the edited server', async () => {
        const request = answerJson({ 'ssh-connection-tests': { body: { success: true, message: 'ok' } } });
        const { user } = renderEdit();

        expect(screen.getByRole('switch', { name: 'Use SSH Tunnel' })).toBeChecked();
        await user.click(screen.getByRole('button', { name: 'Test SSH' }));

        expect(await screen.findByRole('button', { name: 'Connected' })).toBeInTheDocument();
        const sent = request.mock.calls.map(([config]) => sentJson(config)).find((body) => (body as { ssh_host?: string }).ssh_host);
        expect(sent).toEqual(expect.objectContaining({ ssh_config_mode: 'existing', ssh_host: 'bastion.example.com', ssh_password: '' }));
    });
});

describe('server form: SSH errors', () => {
    it('shows the SSH fields of a saved configuration when one of them is invalid', async () => {
        answerJson({});
        const { user, visit } = renderEdit();
        visit.mockImplementation((_url, options) => options?.onError?.({ ssh_host: 'The ssh host field is required.' }));

        expect(screen.queryByRole('textbox', { name: 'SSH Host' })).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Update Database Server' }));

        expect(screen.getByRole('textbox', { name: 'SSH Host' })).toHaveAttribute('aria-invalid', 'true');
    });
});
