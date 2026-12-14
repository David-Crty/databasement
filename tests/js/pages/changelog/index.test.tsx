import { screen } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/changelog/index/default';
import { renderPage } from '@tests/render-page';
import ChangelogIndex from '@/pages/changelog/index';

describe('changelog page', () => {
    it('renders the changelog and the running version', () => {
        renderPage(ChangelogIndex, { props, shared });

        expect(screen.getByText('What changed in each release of Databasement')).toBeInTheDocument();
        expect(screen.getByText(props.currentVersion ?? '')).toBeInTheDocument();
        expect(document.querySelector('.changelog h2')).not.toBeNull();
    });

    it('explains when the build has no changelog', () => {
        renderPage(ChangelogIndex, { props: { ...props, html: '', currentVersion: null }, shared });

        expect(screen.getByText('No changelog is available for this build')).toBeInTheDocument();
    });
});
