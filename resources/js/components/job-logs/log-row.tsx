import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

import type { JobLogLine } from './types';

const BADGE_CLASS: Record<string, string> = {
    error: 'badge-error',
    warning: 'badge-warning',
    success: 'badge-success',
    command: 'badge-neutral',
};

const BORDER_CLASS: Record<string, string> = {
    error: 'border-l-error bg-error/5',
    warning: 'border-l-warning',
    success: 'border-l-success',
};

/**
 * One line of a job's log; a command, an error or a line with context opens
 * on its details.
 */
export function LogRow({ log }: { log: JobLogLine }) {
    const isCommand = log.command !== null;
    const isError = log.state === 'error';
    const hasDetails = isCommand || log.context !== null || isError;
    const badge = (
        <span className={cn('badge badge-sm', BADGE_CLASS[log.level] ?? 'badge-info')}>{log.level.charAt(0).toUpperCase() + log.level.slice(1)}</span>
    );
    const heading = (
        <div className="flex w-full flex-col gap-1 sm:flex-row sm:items-center">
            <div className="flex flex-shrink-0 items-center gap-2 sm:w-36">
                <span className="font-mono text-xs whitespace-nowrap text-base-content/70 sm:text-sm">
                    {log.time}
                    <span className="text-base-content/50 sm:hidden"> · {log.date}</span>
                    <span className="hidden sm:inline"> {log.date}</span>
                </span>
                <span className="sm:hidden">{badge}</span>
            </div>
            <div className="ml-2 hidden w-24 flex-shrink-0 sm:block">
                <span className="inline-flex w-full">
                    {badge}
                    {log.running && <Spinner className="ml-1 loading-xs text-warning" />}
                </span>
            </div>
            <div className="min-w-0 flex-1 overflow-hidden pr-2 sm:pr-4">
                {isCommand ? (
                    <code className="block truncate rounded bg-neutral px-2 py-1 font-mono text-xs text-neutral-content">
                        <span className="text-success">$</span> {log.command}
                    </code>
                ) : (
                    <span className={cn('block truncate text-sm', isError && 'text-error')}>{log.message}</span>
                )}
            </div>
        </div>
    );

    return (
        <div className={cn('flex border-l-4', BORDER_CLASS[log.state] ?? 'border-l-info')}>
            {hasDetails ? (
                <details className="collapse-plus collapse flex-1 rounded-none border-none">
                    <summary className="collapse-title px-4 py-3">{heading}</summary>
                    <div className="collapse-content">
                        <LogDetails log={log} />
                    </div>
                </details>
            ) : (
                <div className="flex-1 px-4 py-3">{heading}</div>
            )}
        </div>
    );
}

function LogDetails({ log }: { log: JobLogLine }) {
    const isError = log.state === 'error';

    if (log.command !== null) {
        return (
            <div className="space-y-3 py-3">
                <div className="mockup-code max-h-64 overflow-auto text-sm">
                    <pre data-prefix="$">
                        <code>{log.command}</code>
                    </pre>
                    {log.output.map((line, index) =>
                        line.truncated ? (
                            <pre key={index} data-prefix="…">
                                <code className="text-warning">{line.text}</code>
                            </pre>
                        ) : (
                            <pre key={index} data-prefix=">">
                                <code className={cn(isError && 'text-error')}>{line.text}</code>
                            </pre>
                        ),
                    )}
                </div>
                {(log.running || log.exitCode !== null || log.duration !== null) && (
                    <div className="flex items-center gap-2">
                        {log.running ? (
                            <div className="badge gap-1 badge-sm badge-warning">
                                <Spinner className="loading-xs" />
                                {__('Running')}
                            </div>
                        ) : (
                            log.exitCode !== null && (
                                <>
                                    <span className="text-xs text-base-content/50">{__('Exit code')}:</span>
                                    <span className={cn('badge badge-sm', log.exitCode === 0 ? 'badge-success' : 'badge-error')}>{log.exitCode}</span>
                                </>
                            )
                        )}
                        {log.duration !== null && (
                            <>
                                <span className="text-xs text-base-content/50">{__('Duration')}:</span>
                                <span className="text-xs text-base-content/80">{log.duration}</span>
                            </>
                        )}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-3 py-3">
            <div>
                <div className="mb-1 text-xs text-base-content/50">{__('Message')}</div>
                <div className={cn('overflow-x-auto rounded bg-base-300 p-3 text-sm', isError && 'text-error')}>{log.message}</div>
            </div>
            {log.context !== null && (
                <div>
                    <div className="mb-1 text-xs text-base-content/50">{__('Context')}</div>
                    <div className="overflow-x-auto rounded bg-base-300 p-3 font-mono text-xs">
                        <pre className="text-base-content/80">{log.context}</pre>
                    </div>
                </div>
            )}
        </div>
    );
}
