import type { DatabaseTypeOption, SectionProps } from '../types';

export interface ConnectionProps extends SectionProps {
    type: DatabaseTypeOption;
    /** Editing a saved server: a blank password keeps the stored one. */
    editing: boolean;
}
