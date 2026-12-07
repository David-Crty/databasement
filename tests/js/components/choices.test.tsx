import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { Choices } from '@/components/ui/choices';

function Harness({ initial = [] as string[] }) {
    const [value, setValue] = useState(initial);

    return (
        <Choices
            label="Volumes"
            value={value}
            onChange={setValue}
            options={[
                { value: 'a', label: 'Alpha' },
                { value: 'b', label: 'Beta' },
                { value: 'c', label: 'Gamma', disabled: true },
            ]}
        />
    );
}

describe('Choices', () => {
    it('picks options from the filtered list and removes them as badges', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.click(screen.getByRole('combobox', { name: 'Volumes' }));
        await user.click(screen.getByRole('option', { name: 'Alpha' }));
        expect(screen.getByRole('option', { name: 'Alpha' })).toHaveAttribute('aria-selected', 'true');

        await user.type(screen.getByRole('combobox'), 'bet');
        expect(screen.queryByRole('option', { name: 'Alpha' })).not.toBeInTheDocument();
        await user.keyboard('{Enter}');
        expect(screen.getByRole('button', { name: 'Remove Beta' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Remove Alpha' }));
        expect(screen.queryByRole('button', { name: 'Remove Alpha' })).not.toBeInTheDocument();
    });

    it('does not pick a disabled option and says when nothing matches', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.click(screen.getByRole('combobox'));
        await user.click(screen.getByRole('option', { name: 'Gamma' }));
        expect(screen.queryByRole('button', { name: 'Remove Gamma' })).not.toBeInTheDocument();

        await user.type(screen.getByRole('combobox'), 'zzz');
        expect(screen.getByText('No results found.')).toBeInTheDocument();

        await user.keyboard('{Escape}');
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('moves through the options with the arrow keys', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.click(screen.getByRole('combobox'));
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('combobox')).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: 'Beta' }).id);

        await user.keyboard('{Enter}');
        expect(screen.getByRole('button', { name: 'Remove Beta' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Remove Alpha' })).not.toBeInTheDocument();
    });

    it('removes the last pick with backspace', async () => {
        const user = userEvent.setup();
        render(<Harness initial={['a', 'b']} />);

        await user.click(screen.getByRole('combobox'));
        await user.keyboard('{Backspace}');
        expect(screen.queryByRole('button', { name: 'Remove Beta' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Remove Alpha' })).toBeInTheDocument();
    });
});
