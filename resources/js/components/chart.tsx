import ChartJS from 'chart.js/auto';
import type { ChartConfiguration, ChartData, ChartOptions, ChartType, TooltipItem } from 'chart.js';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/cn';

export interface ChartProps<T extends ChartType> {
    type: T;
    /** A dataset colour may name a daisyUI variable (`'--color-success'`): it is read from the active theme. */
    data: ChartData<T>;
    /** Compared by content, like `data`: a new callback alone does not redraw the chart. */
    options?: ChartOptions<T>;
    /**
     * Shown in the tooltip in place of the raw value, by data index: sizes
     * formatted by PHP for a chart of bytes.
     */
    tooltipValues?: string[];
    /** The accessible name of the chart. */
    label: string;
    className?: string;
}

/**
 * A chart.js chart. It is drawn again when its configuration or the theme
 * changes, since the colours are resolved from the theme's CSS variables.
 */
export function Chart<T extends ChartType>({ type, data, options, tooltipValues, label, className }: ChartProps<T>) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const theme = useThemeChanges();
    const configuration = JSON.stringify({ type, data, options, tooltipValues });

    useEffect(() => {
        if (!canvas.current) {
            return;
        }

        const chart = new ChartJS(canvas.current, buildConfiguration({ type, data, options, tooltipValues }));

        return () => chart.destroy();
        // Rebuilt when the configuration's content changes, not on every new object holding it.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [configuration, theme]);

    return (
        <div className={cn('relative', className)}>
            <canvas ref={canvas} role="img" aria-label={label} />
        </div>
    );
}

function buildConfiguration<T extends ChartType>({
    type,
    data,
    options,
    tooltipValues,
}: Pick<ChartProps<T>, 'type' | 'data' | 'options' | 'tooltipValues'>): ChartConfiguration<T> {
    const style = getComputedStyle(document.documentElement);
    const resolve = (color: unknown): unknown => (typeof color === 'string' && color.startsWith('--') ? style.getPropertyValue(color).trim() : color);
    const resolveAll = (color: unknown): unknown => (Array.isArray(color) ? color.map(resolve) : resolve(color));

    const themed = copy(data);

    for (const dataset of themed.datasets) {
        Object.assign(dataset, { backgroundColor: resolveAll(dataset.backgroundColor), borderColor: resolveAll(dataset.borderColor) });
    }

    return { type, data: themed, options: withTooltipValues(options, tooltipValues) };
}

/** A deep copy of the plain objects and arrays, keeping functions (scriptable options) as they are. */
function copy<V>(value: V): V {
    if (Array.isArray(value)) {
        return value.map(copy) as V;
    }

    if (typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype) {
        return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, copy(entry)])) as V;
    }

    return value;
}

function withTooltipValues<T extends ChartType>(options: ChartOptions<T> | undefined, values: string[] | undefined): ChartOptions<T> | undefined {
    if (!values) {
        return options;
    }

    const label = (item: TooltipItem<T>) => `${item.label}: ${values[item.dataIndex] ?? ''}`;

    const tooltip = Object.assign({}, options?.plugins?.tooltip, { callbacks: Object.assign({}, options?.plugins?.tooltip?.callbacks, { label }) });

    return Object.assign({}, options, { plugins: Object.assign({}, options?.plugins, { tooltip }) });
}

/**
 * A counter that moves when the daisyUI theme of the page changes.
 */
function useThemeChanges(): number {
    const [changes, setChanges] = useState(0);

    useEffect(() => {
        const observer = new MutationObserver(() => setChanges((count) => count + 1));

        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        return () => observer.disconnect();
    }, []);

    return changes;
}
