import { EllipsisVerticalIcon } from '@heroicons/react/24/outline';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Dropdown } from '@/components/ui/dropdown';
import { MenuItem } from '@/components/ui/menu';

describe('dropdown', () => {
    it('opens on its button and closes on a choice, a click outside or Escape', async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(
            <>
                <p>Outside</p>
                <Dropdown icon={EllipsisVerticalIcon} label="Actions" right>
                    <MenuItem title="Run" onClick={onClick} />
                </Dropdown>
            </>,
        );
        const trigger = screen.getByRole('button', { name: 'Actions' });

        await user.click(trigger);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await user.click(screen.getByRole('button', { name: 'Run' }));
        expect(onClick).toHaveBeenCalled();
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();

        await user.click(trigger);
        await user.click(screen.getByText('Outside'));
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();

        await user.click(trigger);
        expect(screen.getByRole('button', { name: 'Run' })).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();

        await user.click(trigger);
        await user.click(trigger);
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
});
