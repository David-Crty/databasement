import type { ChangeEvent } from 'react';

export type VolumeConfig = Record<string, string | number | boolean | null>;

export interface ConnectorProps {
    config: VolumeConfig;
    errors: Partial<Record<string, string>>;
    onChange: (field: string, value: string | boolean) => void;
    /** The volume holds snapshots: its location fields are locked. */
    locked: boolean;
    /** Editing a saved volume: a blank secret keeps the stored one. */
    editing: boolean;
}

/**
 * The props binding a text input to one config field.
 */
export function textField({ config, errors, onChange, locked }: ConnectorProps, field: string, { credential = false } = {}) {
    const value = config[field];

    return {
        value: value === null || value === undefined ? '' : String(value),
        error: errors[`config.${field}`],
        disabled: locked && !credential,
        onChange: (event: ChangeEvent<HTMLInputElement>) => onChange(field, event.target.value),
    };
}

/**
 * The props binding a checkbox to one config field.
 */
export function checkboxField({ config, errors, onChange, locked }: ConnectorProps, field: string) {
    return {
        checked: Boolean(config[field]),
        error: errors[`config.${field}`],
        disabled: locked,
        onChange: (checked: boolean) => onChange(field, checked),
    };
}
