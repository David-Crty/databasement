import { Card } from '@/components/ui/card';

/**
 * The skeleton of a card whose deferred props are still loading: a stat, a
 * chart or a list.
 */
export function LazyPlaceholder({ type }: { type: 'stats' | 'chart' | 'list' }) {
    return (
        <div aria-busy="true">
            <Card>
                {type === 'stats' && (
                    <div className="flex items-center gap-4">
                        <div className="h-12 w-12 skeleton rounded-lg" />
                        <div className="flex-1 space-y-2">
                            <div className="h-4 w-20 skeleton" />
                            <div className="h-6 w-16 skeleton" />
                        </div>
                    </div>
                )}
                {type === 'chart' && (
                    <>
                        <div className="mb-1 h-4 w-32 skeleton" />
                        <div className="mb-4 h-3 w-20 skeleton" />
                        <div className="h-48 skeleton" />
                    </>
                )}
                {type === 'list' && (
                    <>
                        <div className="mb-4 h-5 w-28 skeleton" />
                        <div className="space-y-3">
                            {[0, 1, 2, 3, 4].map((row) => (
                                <div key={row} className="flex items-center gap-3">
                                    <div className="h-5 w-16 skeleton" />
                                    <div className="h-5 flex-1 skeleton" />
                                    <div className="h-5 w-20 skeleton" />
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </Card>
        </div>
    );
}
