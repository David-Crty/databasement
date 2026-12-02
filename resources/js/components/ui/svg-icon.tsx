import { cn } from '@/lib/cn';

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
