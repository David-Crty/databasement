import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Popover } from '@/components/ui/popover';

describe('popover', () => {
    const renderPopover = () => {
        const user = userEvent.setup();
        render(
            <>
                <p>Outside</p>
                <Popover trigger="SSH" label="SSH">
                    Via bastion
                </Popover>
            </>,
        );

        return { user, trigger: screen.getByRole('button', { name: 'SSH' }) };
    };

    it('opens on keyboard focus, describes its trigger, and closes on Escape', async () => {
        const { user, trigger } = renderPopover();

        await user.tab();
        expect(screen.getByRole('tooltip')).toHaveTextContent('Via bastion');
        expect(trigger).toHaveAccessibleDescription('Via bastion');

        await user.keyboard('{Escape}');
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('stays open once clicked, until a click outside, a second click or a scroll', async () => {
        const { user, trigger } = renderPopover();

        await user.click(trigger);
        await user.unhover(trigger);
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
        await user.click(screen.getByText('Outside'));
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        await user.click(trigger);
        await user.click(trigger);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        await user.click(trigger);
        fireEvent.scroll(window);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('runs its click action instead of pinning when it has one', async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(
            <Popover trigger="Job" label="Job" onClick={onClick}>
                Details
            </Popover>,
        );

        await user.click(screen.getByRole('button', { name: 'Job' }));
        expect(onClick).toHaveBeenCalled();
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
});
