import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button } from '@/components/ui/button';

describe('tooltip', () => {
    it('shows a button tooltip on hover and keyboard focus, outside the button, and hides it on a click or Escape', async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(
            <div style={{ overflow: 'auto' }}>
                <Button tooltip="Delete" onClick={onClick} />
            </div>,
        );
        const button = screen.getByRole('button', { name: 'Delete' });

        await user.hover(button);
        expect(screen.getByRole('tooltip')).toHaveTextContent('Delete');
        expect(screen.getByRole('tooltip').parentElement).toBe(document.body);

        await user.click(button);
        expect(onClick).toHaveBeenCalled();
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        await user.unhover(button);
        await user.tab();
        await user.tab({ shift: true });
        expect(button).toHaveFocus();
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        await user.hover(button);
        fireEvent.scroll(window);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('describes the focused control and hides when the keyboard activates it', async () => {
        const user = userEvent.setup();
        render(<Button label="Delete" tooltip="Deletes every snapshot" />);
        const button = screen.getByRole('button', { name: 'Delete' });

        await user.tab();
        expect(button).toHaveAccessibleDescription('Deletes every snapshot');

        await user.keyboard('{Enter}');
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        expect(button).not.toHaveAttribute('aria-describedby');
    });

    it('opens inside the dialog holding its trigger', async () => {
        const user = userEvent.setup();
        render(
            <dialog open>
                <Button tooltip="Edit" />
            </dialog>,
        );

        await user.hover(screen.getByRole('button', { name: 'Edit' }));
        expect(screen.getByRole('tooltip').parentElement).toBe(document.querySelector('dialog'));
    });
});
