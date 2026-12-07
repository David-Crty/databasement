import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { showToast, Toaster } from '@/components/ui/toaster';

describe('toaster', () => {
    it('shows a toast sent before it mounted, and closes on click', async () => {
        showToast({ type: 'success', message: 'Volume created!', description: null });
        render(<Toaster />);

        const toast = screen.getByRole('button', { name: 'Volume created!' });
        expect(toast).toHaveClass('alert-success');

        await userEvent.click(toast);
        expect(screen.queryByText('Volume created!')).not.toBeInTheDocument();
    });

    it('closes by itself after its timeout', () => {
        vi.useFakeTimers();
        render(<Toaster />);

        act(() => showToast({ type: 'error', message: 'Failed', description: 'Details' }));
        expect(screen.getByText('Details')).toBeInTheDocument();

        act(() => vi.advanceTimersByTime(9100));
        expect(screen.queryByText('Failed')).not.toBeInTheDocument();
        vi.useRealTimers();
    });
});
