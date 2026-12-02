import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { Choices } from '@/components/ui/choices';

function Host({ onChange }: { onChange: (value: string[]) => void }) {
    const [value, setValue] = useState<string[]>([]);

    return (
        <Choices
            label="Databases"
            options={['app', 'users', 'orders'].map((name) => ({ value: name, label: name }))}
            value={value}
            onChange={(next) => {
                setValue(next);
                onChange(next);
            }}
        />
    );
}

describe('choices', () => {
    it('filters, picks and removes options', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Host onChange={onChange} />);

        await user.type(screen.getByRole('combobox', { name: 'Databases' }), 'ord');
        expect(screen.getAllByRole('option')).toHaveLength(1);
        await user.click(screen.getByRole('option', { name: 'orders' }));
        expect(onChange).toHaveBeenLastCalledWith(['orders']);

        await user.clear(screen.getByRole('combobox', { name: 'Databases' }));
        screen.getByRole('option', { name: 'app' }).focus();
        await user.keyboard('{Enter}');
        expect(onChange).toHaveBeenLastCalledWith(['orders', 'app']);

        await user.click(screen.getByRole('button', { name: 'Remove orders' }));
        expect(onChange).toHaveBeenLastCalledWith(['app']);

        await user.type(screen.getByRole('combobox', { name: 'Databases' }), 'zzz');
        expect(screen.getByText('No results found.')).toBeInTheDocument();
    });
});
