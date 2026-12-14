import type { ComponentType, SVGProps } from 'react';

/**
 * A Heroicon or local SVG component, passed by reference so unused icons are
 * tree-shaken: `icon={ServerStackIcon}`.
 */
export type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;
