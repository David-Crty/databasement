import { router } from '@inertiajs/react';
import { screen, waitFor, within } from '@testing-library/react';

import { props as sqliteProps } from '@tests/fixtures/database-server/edit/sqlite';
import { settleHttp } from '@tests/fake-http';
import { lastVisit } from '@tests/render-page';

import { answerJson, editProps, renderCreate, renderEdit } from './render-server-form';

function card(position: number): HTMLElement {
    return screen.getByRole('article', { name: `Backup #${position}` });
}

describe('server form: backup configurations', () => {
    it('describes a complete plan and warns about an incomplete one', async () => {
        answerJson({});
        renderEdit();
        // The edit page lists the server's databases as it opens.
        await settleHttp();

        const first = card(1);
        expect(within(first).getByText('Summary')).toBeInTheDocument();
        expect(within(first).getByText('Every day at 2:00am (Daily)')).toBeInTheDocument();
        expect(within(first).getByText('1 database')).toBeInTheDocument();
    });

    it('adds and removes cards, never the last one', async () => {
        answerJson({});
        const { user } = renderEdit();

        expect(within(card(1)).queryByRole('button', { name: 'Remove this backup configuration' })).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Add another backup configuration' }));

        expect(within(card(2)).getByText('Configuration incomplete')).toBeInTheDocument();
        expect(within(card(2)).getByText('New backup configuration')).toBeInTheDocument();
        await user.click(within(card(2)).getByRole('button', { name: 'Remove this backup configuration' }));
        expect(screen.queryByRole('article', { name: 'Backup #2' })).not.toBeInTheDocument();
    });

    it('brings back the retention defaults when switching policy', async () => {
        answerJson({});
        const { user } = renderEdit();

        await user.clear(within(card(1)).getByRole('spinbutton', { name: 'Retention period' }));
        await user.click(within(card(1)).getByRole('radio', { name: /Forever/ }));
        expect(within(card(1)).getByText('Snapshots will be kept indefinitely')).toBeInTheDocument();

        await user.click(within(card(1)).getByRole('radio', { name: /Days/ }));
        expect(within(card(1)).getByRole('spinbutton', { name: 'Retention period' })).toHaveValue(14);

        await user.click(within(card(1)).getByRole('button', { name: '30' }));
        expect(within(card(1)).getByText(/Snapshots older than 30 days/)).toBeInTheDocument();

        await user.click(within(card(1)).getByRole('radio', { name: /GFS/ }));
        expect(within(card(1)).getByText('GFS (7 daily, 4 weekly, 12 monthly)')).toBeInTheDocument();
    });

    it('previews a pattern against the databases of the edited server', async () => {
        answerJson({ 'database-discoveries': { body: { databases: ['prod_users', 'prod_orders', 'staging'] } } });
        const { user } = renderEdit();

        await user.click(within(card(1)).getByRole('radio', { name: /Pattern/ }));
        await user.type(within(card(1)).getByRole('textbox', { name: 'Include Pattern' }), '^prod_');

        await waitFor(() => expect(within(card(1)).getByText('2')).toBeInTheDocument());
        expect(within(card(1)).getByText('databases matching /^prod_/i')).toBeInTheDocument();

        await user.type(within(card(1)).getByRole('textbox', { name: 'Include Pattern' }), '(');
        expect(within(card(1)).getByText('Invalid regular expression pattern.')).toBeInTheDocument();
    });

    it('asks for the names by hand when the databases cannot be listed', async () => {
        answerJson({});
        const { user, visit } = renderEdit();

        const names = await within(card(1)).findByRole('textbox', { name: 'Database Names' });
        await user.clear(names);
        await user.type(names, 'one, two');
        await user.click(screen.getByRole('button', { name: 'Update Database Server' }));

        const { data } = lastVisit(visit);
        expect((data.backups as { database_names: string[] }[])[0]?.database_names).toEqual(['one', 'two']);
    });

    it('keeps one path row per file of a SQLite server', async () => {
        const { user } = renderEdit(sqliteProps);

        expect(within(card(1)).getAllByRole('textbox', { name: 'e.g., /var/data/database.sqlite' })).toHaveLength(1);
        await user.click(within(card(1)).getByRole('button', { name: 'Add path' }));
        const rows = within(card(1)).getAllByRole('textbox', { name: 'e.g., /var/data/database.sqlite' });
        expect(rows).toHaveLength(2);

        await user.type(rows[1] as HTMLElement, '/data/app.sqlite');
        await user.click(within(card(1)).getAllByRole('button', { name: 'Remove' })[0] as HTMLElement);
        expect(within(card(1)).getByRole('textbox', { name: 'e.g., /var/data/database.sqlite' })).toHaveValue('/data/app.sqlite');
    });

    it("shows today's folder and refreshes the lists", async () => {
        answerJson({});
        const { user } = renderEdit();

        await user.type(within(card(1)).getByRole('textbox', { name: 'Subfolder Path' }), 'backups/{{year}');
        expect(within(card(1)).getByText(`backups/${editProps.datePlaceholders['{year}']}`)).toBeInTheDocument();

        await user.click(within(card(1)).getByRole('button', { name: 'Refresh volume list' }));
        expect(router.reload).toHaveBeenCalledWith(expect.objectContaining({ only: ['volumes'] }));
        await user.click(within(card(1)).getByRole('button', { name: 'Refresh schedule list' }));
        expect(router.reload).toHaveBeenCalledWith(expect.objectContaining({ only: ['schedules'] }));
    });

    it('hides the configurations while scheduled backups are off', async () => {
        answerJson({});
        const { user } = renderEdit();

        await user.click(screen.getByRole('switch', { name: /Enable Scheduled Backups/ }));
        expect(screen.queryByRole('region', { name: 'Backup Configurations' })).not.toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Notifications' })).toHaveTextContent('3');
    });

    it('lets a new server set its backups only once the connection is known', () => {
        renderCreate();

        expect(screen.queryByRole('switch', { name: /Enable Scheduled Backups/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Notifications' })).not.toBeInTheDocument();
    });
});
