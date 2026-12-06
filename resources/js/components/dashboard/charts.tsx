import { Chart } from '@/components/chart';
import { JOB_STATUS_COLORS, jobStatusLabel } from '@/components/job-status-indicator';
import { Card } from '@/components/ui/card';
import { __ } from '@/lib/i18n';
import { EmptyState } from '@/components/ui/empty-state';

type ActivityStatus = 'completed' | 'failed' | 'running' | 'pending';

/** DashboardCards::jobsActivity() */
export interface JobsActivity {
    labels: string[];
    series: { status: ActivityStatus; counts: number[] }[];
}

/** DashboardCards::storageDistribution() */
export interface VolumeStorage {
    label: string;
    bytes: number;
    size: string;
}

const VOLUME_COLORS = [
    '--color-primary',
    '--color-secondary',
    '--color-accent',
    '--color-info',
    '--color-success',
    '--color-warning',
    '--color-error',
];

/**
 * The jobs of each of the last 14 days, stacked by status.
 */
export function JobsActivityChart({ activity }: { activity: JobsActivity }) {
    return (
        <Card title={__('Jobs Activity')} subtitle={__('Last 14 days')} shadow>
            <Chart
                type="bar"
                label={__('Jobs Activity')}
                className="h-48"
                data={{
                    labels: activity.labels,
                    datasets: activity.series.map((series) => ({
                        label: jobStatusLabel(series.status),
                        data: series.counts,
                        backgroundColor: JOB_STATUS_COLORS[series.status].variable,
                        borderRadius: 4,
                    })),
                }}
                options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: { stacked: true, grid: { display: false } },
                        y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1 } },
                    },
                    plugins: { legend: { position: 'bottom' } },
                }}
            />
        </Card>
    );
}

/**
 * The size of the snapshots kept on each volume.
 */
export function StorageDistributionChart({ volumes }: { volumes: VolumeStorage[] }) {
    return (
        <Card title={__('Storage by Volume')} shadow className="h-full">
            {volumes.length === 0 ? (
                <EmptyState title={__('No storage used yet')} className="h-48" />
            ) : (
                <Chart
                    type="doughnut"
                    label={__('Storage by Volume')}
                    className="h-48"
                    data={{
                        labels: volumes.map((volume) => volume.label),
                        datasets: [
                            {
                                data: volumes.map((volume) => volume.bytes),
                                backgroundColor: volumes.map((_, index) => VOLUME_COLORS[index % VOLUME_COLORS.length] ?? ''),
                                borderWidth: 0,
                            },
                        ],
                    }}
                    options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: '60%',
                        plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } } },
                    }}
                    tooltipValues={volumes.map((volume) => volume.size)}
                />
            )}
        </Card>
    );
}
