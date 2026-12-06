import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

import { __ } from '@/lib/i18n';

import { Input, type InputProps } from './input';

export function PasswordInput(props: Omit<InputProps, 'type'>) {
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeSlashIcon : EyeIcon;

    return (
        <Input
            {...props}
            type={visible ? 'text' : 'password'}
            autoComplete={props.autoComplete ?? 'new-password'}
            suffix={
                <>
                    {props.suffix}
                    <button
                        type="button"
                        className="btn -m-1 btn-circle btn-ghost btn-xs"
                        aria-label={visible ? __('Hide') : __('Show')}
                        onClick={() => setVisible((value) => !value)}
                    >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                    </button>
                </>
            }
        />
    );
}
