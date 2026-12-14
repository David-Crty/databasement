import { act, render, screen } from '@testing-library/react';
import type { ChartConfiguration, TooltipItem } from 'chart.js';

import { Chart } from '@/components/chart';

const charts = vi.hoisted(() => [] as { config: ChartConfiguration; destroy: () => void; destroyed: boolean }[]);

vi.mock('chart.js/auto', () => ({
    default: class {
        destroyed = false;

        constructor(
            _canvas: HTMLCanvasElement,
            public config: ChartConfiguration,
        ) {
            charts.push(this);
        }

        destroy() {
            this.destroyed = true;
        }
    },
}));

const data = {
    labels: ['a', 'b'],
    datasets: [{ data: [1024, 2048], backgroundColor: ['--color-primary', '#123456'], borderColor: '--color-primary' }],
};

describe('Chart', () => {
    beforeEach(() => {
        charts.length = 0;
        document.documentElement.style.setProperty('--color-primary', 'oklch(50% 0.2 250)');
    });

    it('draws on a labelled canvas, with the theme colours the datasets name', () => {
        render(<Chart type="doughnut" label="Storage" data={data} />);

        expect(screen.getByRole('img', { name: 'Storage' })).toBeInTheDocument();
        expect(charts).toHaveLength(1);
        expect(charts[0]!.config.type).toBe('doughnut');
        expect(charts[0]!.config.data.datasets[0]).toMatchObject({
            data: [1024, 2048],
            backgroundColor: ['oklch(50% 0.2 250)', '#123456'],
            borderColor: 'oklch(50% 0.2 250)',
        });
        expect(data.datasets[0]!.backgroundColor[0]).toBe('--color-primary');
    });

    it('passes scriptable dataset options through', () => {
        const color = () => '#abcdef';

        render(<Chart type="bar" label="Jobs" data={{ labels: ['a'], datasets: [{ data: [1], backgroundColor: color }] }} />);

        expect(charts[0]!.config.data.datasets[0]!.backgroundColor).toBe(color);
    });

    it('shows the given values in the tooltip and keeps the other options', () => {
        render(
            <Chart
                type="doughnut"
                label="Storage"
                data={data}
                options={{ cutout: '60%', plugins: { legend: { position: 'bottom' } } }}
                tooltipValues={['1 KB', '2 KB']}
            />,
        );

        const options = charts[0]!.config.options!;
        const label = options.plugins!.tooltip!.callbacks!.label as (item: Partial<TooltipItem<'doughnut'>>) => string;

        expect(label({ label: 'main (2 KB)', dataIndex: 1 })).toBe('main (2 KB): 2 KB');
        expect(options).toMatchObject({ cutout: '60%', plugins: { legend: { position: 'bottom' } } });
    });

    it('is drawn again when its content or the theme changes, not on every render', async () => {
        const { rerender, unmount } = render(<Chart type="bar" label="Jobs" data={data} />);

        rerender(<Chart type="bar" label="Jobs" data={{ ...data }} />);
        expect(charts).toHaveLength(1);

        rerender(<Chart type="bar" label="Jobs" data={{ ...data, labels: ['c', 'd'] }} />);
        expect(charts).toHaveLength(2);
        expect(charts[0]!.destroyed).toBe(true);

        document.documentElement.style.setProperty('--color-primary', 'red');
        await act(async () => {
            document.documentElement.setAttribute('data-theme', 'light');
            await Promise.resolve();
        });
        expect(charts).toHaveLength(3);
        expect(charts[2]!.config.data.datasets[0]!.borderColor).toBe('red');

        unmount();
        expect(charts[2]!.destroyed).toBe(true);
    });
});
