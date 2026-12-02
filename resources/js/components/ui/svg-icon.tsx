import type { SVGProps } from 'react';

import { cn } from '@/lib/cn';

import type { IconComponent } from './icon';

/**
 * A trusted SVG from `resources/svg`, imported with `?raw` and inlined so it
 * keeps `currentColor`: `<SvgIcon svg={dockerSvg} />`.
 */
export function SvgIcon({ svg, className }: { svg: string; className?: string }) {
    return (
        <span
            className={cn('inline-block h-5 w-5 shrink-0 [&>svg]:h-full [&>svg]:w-full', className)}
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: svg }}
        />
    );
}

/**
 * An `IconComponent` made from a trusted raw SVG, at module scope, so it can
 * be passed by reference like a Heroicon (`<Button icon={RestoreIcon} />`).
 */
export function svgIcon(svg: string): IconComponent {
    return function Icon({ className }: SVGProps<SVGSVGElement>) {
        return <SvgIcon svg={svg} className={className} />;
    };
}
