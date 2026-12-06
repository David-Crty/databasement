import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';

import { listenForFlashToasts } from '@/lib/flash-toasts';
import { loadTranslations, setTranslations } from '@/lib/i18n';
import { listenForNavigationProgress } from '@/lib/navigation-progress';
import { resolvePage } from '@/lib/pages';

let appName = 'Databasement';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: resolvePage,
    setup({ el, App, props }) {
        appName = props.initialPage.props.app.name;
        listenForFlashToasts(props.initialPage);
        listenForNavigationProgress();

        void loadTranslations(props.initialPage.props.app.locale)
            .catch(() => setTranslations('en', {}))
            .then(() => {
                createRoot(el).render(<App {...props} />);
            });
    },
    progress: false,
});
