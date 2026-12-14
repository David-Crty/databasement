import { screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/configuration/application/default';
import { props as readOnlyProps } from '@tests/fixtures/configuration/application/read-only';
import { lastVisit, renderPage } from '@tests/render-page';
import ApplicationConfiguration from '@/pages/configuration/application';

const render = (overrides: Partial<typeof props> = {}) =>
    renderPage(ApplicationConfiguration, { props: { ...props, ...overrides }, shared, url: '/configuration/application' });

describe('application configuration', () => {
    it('shows the environment under the configuration tabs', () => {
        render();

        expect(screen.getByRole('heading', { name: 'Configuration' })).toBeInTheDocument();
        expect(screen.getByText('Manage application settings.')).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Application' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('tab', { name: 'Organizations' })).toHaveAttribute('href', '/configuration/organizations');

        const row = within(screen.getByText('APP_DEBUG').closest('tr')!);
        expect(row.getByText(props.environment[0]!.value)).toBeInTheDocument();
        const card = within(screen.getByRole('heading', { name: 'Application' }).closest('.card')! as HTMLElement);
        expect(card.getByRole('link', { name: 'Documentation' })).toHaveAttribute(
            'href',
            'https://david-crty.github.io/databasement/self-hosting/configuration/application',
        );
    });

    it('saves the Adminer switch, warning about it while it is on', async () => {
        const { user, visit } = render();

        expect(screen.getByText(/same permissions as the database connection user/)).toBeInTheDocument();
        await user.click(screen.getByRole('switch', { name: 'Database Browser' }));
        expect(screen.queryByText(/same permissions as the database connection user/)).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Save Application Settings' }));

        expect(lastVisit(visit)).toEqual({ url: '/configuration/application', method: 'put', data: { adminer_enabled: false } });
    });

    it('is read-only for those who may not change it', () => {
        renderPage(ApplicationConfiguration, { props: readOnlyProps, shared, url: '/configuration/application' });

        expect(screen.getByText('View application settings. Only administrators can modify these settings.')).toBeInTheDocument();
        expect(screen.getByRole('switch', { name: 'Database Browser' })).toBeDisabled();
        expect(screen.queryByRole('button', { name: 'Save Application Settings' })).not.toBeInTheDocument();
    });
});
