import { screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/configuration/authentication/default';
import { renderPage } from '@tests/render-page';
import AuthenticationConfiguration from '@/pages/configuration/authentication';

describe('authentication configuration', () => {
    it('lists the SSO environment variables, read-only', () => {
        renderPage(AuthenticationConfiguration, { props, shared, url: '/configuration/authentication' });

        expect(screen.getByText('OAuth and Single Sign-On authentication settings (read-only).')).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Authentication' })).toHaveAttribute('aria-selected', 'true');
        expect(within(screen.getByText('OAUTH_ONLY_MODE').closest('tr')!).getByText('true')).toBeInTheDocument();
        expect(screen.getAllByRole('row')).toHaveLength(props.environment.length + 1);
    });
});
