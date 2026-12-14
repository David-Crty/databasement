import type { ReactNode } from 'react';

/**
 * The title and line of explanation at the top of every guest page.
 */
export function AuthHeading({ title, description }: { title: ReactNode; description?: ReactNode }) {
    return (
        <div className="flex w-full flex-col text-center">
            <h1 className="text-2xl font-bold">{title}</h1>
            {description && <p className="text-sm opacity-70">{description}</p>}
        </div>
    );
}
