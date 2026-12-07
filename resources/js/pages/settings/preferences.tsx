import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { readTheme, THEMES, writeTheme } from '@/lib/theme';
import { update } from '@/routes/preferences';

export interface Props {
    locales: { value: string; label: string }[];
}

/**
 * The language is saved on the server (a cookie) and reloads the app in it;
 * the theme stays in this browser.
 */
export default function Preferences({ locales }: Props) {
    const locale = usePage().props.app.locale;
    const [theme, setTheme] = useState(readTheme);
    const [switchingTo, setSwitchingTo] = useState<string | null>(null);

    const chooseLocale = (value: string) => {
        setSwitchingTo(value);
        router.visit(update(), { data: { locale: value }, onFinish: () => setSwitchingTo(null) });
    };

    const chooseTheme = (value: string) => {
        writeTheme(value);
        setTheme(value);
    };

    return (
        <div className="mx-auto max-w-7xl">
            <Head title={__('Appearance & Language')} />
            <Header title={__('Appearance & Language')} subtitle={__('Customize your display and language preferences')} separator className="mb-6" />

            <Card title={__('Language')} subtitle={__('Choose your preferred language')} className="mb-6">
                <div className="flex flex-wrap gap-3">
                    {locales.map((option) => (
                        <Button
                            key={option.value}
                            label={option.label}
                            aria-pressed={locale === option.value}
                            className={locale === option.value ? 'btn-primary' : 'btn-outline'}
                            loading={switchingTo === option.value}
                            onClick={() => chooseLocale(option.value)}
                        />
                    ))}
                </div>
            </Card>

            <Card title={__('Theme')} subtitle={__('Choose your preferred theme')} className="mb-6">
                <div className="grid grid-cols-2 gap-4 rounded-box sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {THEMES.map((name) => (
                        <button
                            key={name}
                            type="button"
                            aria-pressed={theme === name}
                            onClick={() => chooseTheme(name)}
                            className={cn(
                                'overflow-hidden rounded-lg border border-base-content/20 text-start outline-2 outline-offset-2 transition-all hover:border-base-content/40',
                                theme === name ? 'outline outline-base-content' : 'outline-transparent',
                            )}
                        >
                            <ThemePreview name={name} />
                        </button>
                    ))}
                </div>
            </Card>
        </div>
    );
}

function ThemePreview({ name }: { name: string }) {
    return (
        <div data-theme={name} className="w-full cursor-pointer bg-base-100 font-sans text-base-content">
            <div className="grid grid-cols-5 grid-rows-3">
                <div className="col-start-1 row-span-2 row-start-1 bg-base-200" />
                <div className="col-start-1 row-start-3 bg-base-300" />
                <div className="col-span-4 col-start-2 row-span-3 row-start-1 flex flex-col gap-1 bg-base-100 p-2">
                    <div className="font-bold">{name}</div>
                    <div className="flex flex-wrap gap-1" aria-hidden="true">
                        {(['primary', 'secondary', 'accent', 'neutral'] as const).map((color) => (
                            <div key={color} className={cn('flex aspect-square w-5 items-center justify-center rounded lg:w-6', SWATCH[color])}>
                                <div className={cn('text-sm font-bold', SWATCH_TEXT[color])}>A</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Literal class names, so Tailwind finds them.
const SWATCH = { primary: 'bg-primary', secondary: 'bg-secondary', accent: 'bg-accent', neutral: 'bg-neutral' };
const SWATCH_TEXT = {
    primary: 'text-primary-content',
    secondary: 'text-secondary-content',
    accent: 'text-accent-content',
    neutral: 'text-neutral-content',
};

Preferences.layout = AppLayout;
