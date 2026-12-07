import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { InputOtp } from '@/components/input-otp';

function Harness({ initial = '', focusOnMount }: { initial?: string; focusOnMount?: boolean }) {
    const [code, setCode] = useState(initial);

    return (
        <>
            <InputOtp
                label="Code"
                value={code}
                onChange={setCode}
                focusOnMount={focusOnMount}
                error={code === '000000' ? 'Invalid code' : undefined}
            />
            <output aria-label="value">{code}</output>
            <button type="button" onClick={() => setCode('')}>
                clear
            </button>
        </>
    );
}

const box = (n: number) => screen.getByRole('textbox', { name: `Code ${n}` });

describe('InputOtp', () => {
    it('steps back over an empty box with Backspace', async () => {
        const user = userEvent.setup();
        render(<Harness initial="12" />);

        await user.click(box(3));
        await user.keyboard('{Backspace}');

        expect(box(2)).toHaveValue('');
        expect(box(2)).toHaveFocus();
        expect(screen.getByLabelText('value')).toHaveTextContent(/^1$/);
    });

    it('takes a digit typed by an input method that bypasses key events', () => {
        render(<Harness focusOnMount={false} />);

        expect(box(1)).not.toHaveFocus();
        fireEvent.change(box(1), { target: { value: '7' } });

        expect(box(1)).toHaveValue('7');
        expect(box(2)).toHaveFocus();
    });

    it('clears a digit deleted from its box', () => {
        render(<Harness initial="123" focusOnMount={false} />);

        fireEvent.change(box(2), { target: { value: '' } });

        expect(box(2)).toHaveValue('');
        expect(screen.getByLabelText('value')).toHaveTextContent(/^13$/);
    });

    it('shows the error and follows a value cleared by its parent', async () => {
        const user = userEvent.setup();
        render(<Harness initial="000000" />);

        expect(screen.getByText('Invalid code')).toBeInTheDocument();
        expect(box(1)).toHaveAttribute('aria-invalid', 'true');

        await user.click(screen.getByRole('button', { name: 'clear' }));
        expect(box(6)).toHaveValue('');
    });
});
