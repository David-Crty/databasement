import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';

import { cn } from '@/lib/cn';

interface InputOtpProps {
    value: string;
    onChange: (value: string) => void;
    /** Names the group; each box is read as "<label> 1", "<label> 2"... */
    label: string;
    digits?: number;
    error?: string;
    /** Focus the first box on mount, as the code is the only field. */
    focusOnMount?: boolean;
}

/**
 * A one-time code typed one digit per box: typing moves forward, Backspace
 * back, and a pasted code fills every box.
 */
export function InputOtp({ value, onChange, label, digits = 6, error, focusOnMount = true }: InputOtpProps) {
    const inputs = useRef<(HTMLInputElement | null)[]>([]);
    const [boxes, setBoxes] = useState(() => split(value, digits));

    // The parent cleared or replaced the code: show its value.
    if (boxes.join('') !== value) {
        setBoxes(split(value, digits));
    }

    useEffect(() => {
        if (focusOnMount) {
            inputs.current[0]?.focus();
        }
    }, [focusOnMount]);

    const setDigit = (index: number, digit: string) => {
        const next = [...boxes];
        next[index] = digit;
        setBoxes(next);
        onChange(next.join(''));
    };

    const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
        if (/^[0-9]$/.test(event.key)) {
            event.preventDefault();
            setDigit(index, event.key);
            inputs.current[index + 1]?.focus();

            return;
        }

        if (event.key === 'Backspace') {
            event.preventDefault();

            if (boxes[index] !== '') {
                setDigit(index, '');

                return;
            }

            if (index > 0) {
                setDigit(index - 1, '');
                inputs.current[index - 1]?.focus();
            }
        }
    };

    const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
        event.preventDefault();
        const pasted = event.clipboardData
            .getData('text')
            .replace(/[^0-9]/g, '')
            .slice(0, digits);

        setBoxes(split(pasted, digits));
        onChange(pasted);
        inputs.current[Math.min(pasted.length, digits - 1)]?.focus();
    };

    return (
        <div className="flex flex-col items-center gap-3">
            <div role="group" aria-label={label} className="flex items-center">
                {boxes.map((digit, index) => (
                    <input
                        key={index}
                        ref={(element) => {
                            inputs.current[index] = element;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]"
                        maxLength={1}
                        autoComplete={index === 0 ? 'one-time-code' : 'off'}
                        aria-label={`${label} ${index + 1}`}
                        aria-invalid={error ? true : undefined}
                        value={digit}
                        onChange={(event) => {
                            const typed = event.target.value.replace(/[^0-9]/g, '').slice(-1);

                            if (typed !== '') {
                                setDigit(index, typed);
                                inputs.current[index + 1]?.focus();
                            } else if (event.target.value === '') {
                                setDigit(index, '');
                            }
                        }}
                        onKeyDown={(event) => onKeyDown(index, event)}
                        onPaste={onPaste}
                        onFocus={(event) => event.target.select()}
                        className={cn(
                            'relative flex size-10 items-center justify-center border border-base-content/20 bg-base-100 text-center text-sm font-medium transition-colors focus:z-10 focus:border-2 focus:border-accent focus:outline-none',
                            index === 0 && 'rounded-l-md',
                            index === digits - 1 && 'rounded-r-md',
                            index > 0 && '-ml-px',
                            error && 'border-error',
                        )}
                    />
                ))}
            </div>
            {error && <p className="text-sm text-error">{error}</p>}
        </div>
    );
}

function split(value: string, digits: number): string[] {
    return Array.from({ length: digits }, (_, index) => value[index] ?? '');
}
