import { DataTable, type Column } from '@/components/ui/data-table';
import { __ } from '@/lib/i18n';

export interface EnvironmentVariable {
    env: string;
    value: string;
    description: string;
}

/**
 * The read-only environment variables of a configuration screen and their
 * current values.
 */
export function EnvironmentTable({ rows }: { rows: EnvironmentVariable[] }) {
    const columns: Column<EnvironmentVariable>[] = [
        { key: 'env', label: __('Environment Variable'), className: 'w-56', render: (row) => <span className="font-mono text-sm">{row.env}</span> },
        {
            key: 'value',
            label: __('Value'),
            className: 'w-64',
            render: (row) => (
                <span className="block max-w-36 truncate font-mono text-sm text-base-content/80 sm:max-w-64" title={row.value}>
                    {row.value}
                </span>
            ),
        },
        { key: 'description', label: __('Description'), render: (row) => <span className="text-sm text-base-content/70">{row.description}</span> },
    ];

    return (
        <div className="-mx-5 overflow-x-auto px-5">
            <DataTable columns={columns} rows={rows} rowKey={(row) => row.env} />
        </div>
    );
}
