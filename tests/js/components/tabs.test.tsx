import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { Tabs } from '@/components/ui/tabs';

function Harness() {
    const [value, setValue] = useState('docker');

    return (
        <Tabs
            value={value}
            onChange={setValue}
            tabs={[
                { value: 'docker', label: 'Docker', content: 'Docker steps' },
                { value: 'helm', label: 'Helm', content: 'Helm steps' },
            ]}
        />
    );
}

describe('tabs', () => {
    it('is one tab stop and moves between tabs with the arrow keys', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.tab();
        expect(screen.getByRole('tab', { name: 'Docker' })).toHaveFocus();
        expect(screen.getByRole('tab', { name: 'Helm' })).toHaveAttribute('tabindex', '-1');

        await user.keyboard('{ArrowRight}');
        expect(screen.getByRole('tab', { name: 'Helm' })).toHaveFocus();
        expect(screen.getByRole('tabpanel')).toHaveTextContent('Helm steps');

        await user.keyboard('{ArrowRight}');
        expect(screen.getByRole('tab', { name: 'Docker' })).toHaveFocus();
        expect(screen.getByRole('tabpanel')).toHaveTextContent('Docker steps');
    });
});
