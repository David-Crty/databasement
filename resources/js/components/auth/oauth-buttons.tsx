import { KeyIcon } from '@heroicons/react/24/outline';

import gitlabSvg from '../../../svg/brands/gitlab.svg?raw';
import googleSvg from '../../../svg/brands/google.svg?raw';
import { GithubIcon } from '@/components/github-icon';
import { SvgIcon } from '@/components/ui/svg-icon';
import { __ } from '@/lib/i18n';

export interface OAuthProvider {
    key: string;
    label: string;
    /** The provider's redirect route: a full page load, not an Inertia visit. */
    url: string;
}

function ProviderIcon({ provider }: { provider: string }) {
    switch (provider) {
        case 'github':
            return <GithubIcon className="h-5 w-5" />;
        case 'google':
            return <SvgIcon svg={googleSvg} />;
        case 'gitlab':
            return <SvgIcon svg={gitlabSvg} />;
        default:
            return <KeyIcon className="h-5 w-5" aria-hidden="true" />;
    }
}

export function OAuthButtons({ providers }: { providers: OAuthProvider[] }) {
    return (
        <div className="flex flex-col gap-3">
            {providers.map((provider) => (
                <a key={provider.key} href={provider.url} className="btn w-full gap-2 btn-outline">
                    <ProviderIcon provider={provider.key} />
                    {__('Continue with :provider', { provider: provider.label })}
                </a>
            ))}
        </div>
    );
}
