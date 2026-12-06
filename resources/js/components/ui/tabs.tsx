import { useId, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface Tab<V extends string = string> {
    value: V;
    label: ReactNode;
    icon?: ReactNode;
    content: ReactNode;
}

interface TabsProps<V extends string> {
    tabs: Tab<V>[];
    value: V;
    onChange: (value: V) => void;
    /** Classes of each tab label (`tabs-sm`, ...). */
    labelClassName?: string;
    className?: string;
}

/**
 * daisyUI bordered tabs, with the daisyUI `tabs-border` classes; only the selected
 * panel is mounted.
 */
export function Tabs<V extends string>({ tabs, value, onChange, labelClassName, className }: TabsProps<V>) {
    const id = useId();
    const selected = tabs.find((tab) => tab.value === value) ?? tabs[0];

    return (
        <div className={className}>
            <div role="tablist" className="tabs tabs-border scrollbar-none flex-nowrap overflow-x-auto">
                {tabs.map((tab) => (
                    <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        id={`${id}-${tab.value}-tab`}
                        aria-selected={tab.value === selected?.value}
                        aria-controls={`${id}-${tab.value}-panel`}
                        className={cn(
                            'tab flex flex-nowrap items-center gap-3 px-4 whitespace-nowrap',
                            labelClassName,
                            tab.value === selected?.value && 'tab-active',
                        )}
                        onClick={() => onChange(tab.value)}
                    >
                        {tab.icon}
                        {tab.label}
                    </button>
                ))}
            </div>
            {selected && (
                <div
                    role="tabpanel"
                    id={`${id}-${selected.value}-panel`}
                    aria-labelledby={`${id}-${selected.value}-tab`}
                    className="tab-content block rounded-none border-t-base-content/10 px-3 py-5"
                >
                    {selected.content}
                </div>
            )}
        </div>
    );
}
