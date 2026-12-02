import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';

import { listenForFlashToasts } from '@/lib/flash-toasts';
import { loadTranslations } from '@/lib/i18n';
import { resolvePage } from '@/lib/pages';

let appName = 'Databasement';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: resolvePage,
    setup({ el, App, props }) {
        appName = props.initialPage.props.app.name;
        listenForFlashToasts(props.initialPage);

        void loadTranslations(props.initialPage.props.app.locale).then(() => {
            createRoot(el).render(<App {...props} />);
        });
    },
    progress: { color: 'var(--color-primary)' },
});
