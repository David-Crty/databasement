import { Head, usePage } from '@inertiajs/react';

import { LogoIcon } from '@/components/logo-icon';
import { __ } from '@/lib/i18n';
import { home } from '@/routes';

export interface Props {
    status: 403 | 404 | 500 | 503;
}

/**
 * Rendered by the exception handler (AppServiceProvider) for page errors.
 */
export default function ErrorPage({ status }: Props) {
    const { props } = usePage();
    const messages: Record<Props['status'], { title: string; description: string }> = {
        403: { title: __('Forbidden'), description: __('You are not allowed to access this page.') },
        404: { title: __('Page not found'), description: __('The page you are looking for does not exist.') },
        500: { title: __('Server Error'), description: __('Something went wrong on our side.') },
        503: { title: __('Service Unavailable'), description: __('Databasement is down for maintenance. Please try again shortly.') },
    };
    const { title, description } = messages[status];

    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
            <Head title={title} />
            <LogoIcon className="h-16 w-16" />
            <p className="font-mono text-5xl font-extrabold text-base-content/40">{status}</p>
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="text-base-content/60">{description}</p>
            <a href={home.url()} className="btn btn-primary">
                {props.auth.user ? __('Dashboard') : __('Log in')}
            </a>
        </div>
    );
}
