import { DocumentTextIcon } from '@heroicons/react/24/outline';
import { Head, usePage } from '@inertiajs/react';

import { GithubIcon } from '@/components/github-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';

export interface Props {
    /** CHANGELOG.md rendered by the server, Markdown HTML with raw HTML stripped. */
    html: string;
    currentVersion: string | null;
}

export default function ChangelogIndex({ html, currentVersion }: Props) {
    const { props } = usePage();

    return (
        <>
            <Head title={__('Changelog')} />

            <Header
                title={__('Changelog')}
                subtitle={__('What changed in each release of Databasement')}
                separator
                actions={
                    <>
                        {currentVersion && <Badge value={currentVersion} className="badge-soft font-mono badge-primary" />}
                        <Button
                            label={__('GitHub releases')}
                            icon={GithubIcon}
                            href={`${props.app.repositoryUrl}/releases`}
                            newTab
                            className="btn-ghost btn-sm"
                        />
                    </>
                }
            />

            <Card shadow>
                {html ? (
                    <div className="changelog" dangerouslySetInnerHTML={{ __html: html }} />
                ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <DocumentTextIcon className="mb-3 h-10 w-10 text-base-content/30" aria-hidden="true" />
                        <p className="font-medium">{__('No changelog is available for this build')}</p>
                    </div>
                )}
            </Card>
        </>
    );
}

ChangelogIndex.layout = AppLayout;
