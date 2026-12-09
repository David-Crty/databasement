import { showToast } from '@/components/ui/toaster';
import { trans_choice } from '@/lib/i18n';

/**
 * Report a failed submit of a long form: field errors are easy to miss when
 * the button sits screens below them, so also toast the first message and
 * bring the first invalid field into view, opening any `<details>` around it.
 */
export function surfaceValidationErrors(errors: Record<string, string | undefined>): void {
    const messages = Object.values(errors).filter((message): message is string => Boolean(message));

    if (messages.length === 0) {
        return;
    }

    showToast({
        type: 'error',
        message: trans_choice('{1} :count field needs your attention|[2,*] :count fields need your attention', messages.length),
        description: messages[0] ?? null,
    });

    revealFirstError(new Set(messages), 10);
}

/**
 * The first message of this response in the page, once React has rendered it:
 * a frame may run before the new errors are committed, when only the previous
 * submit's messages are on screen. A form that renders no text for a field's
 * error falls back to the first invalid control.
 */
function revealFirstError(messages: Set<string>, framesLeft: number): void {
    requestAnimationFrame(() => {
        const message = Array.from(document.querySelectorAll<HTMLElement>('.text-error')).find(
            (element) => messages.has(element.textContent?.trim() ?? '') && !element.closest('[aria-live]'),
        );

        if (!message && framesLeft > 0) {
            revealFirstError(messages, framesLeft - 1);

            return;
        }

        const field = message ? fieldOf(message) : document.querySelector<HTMLElement>('[aria-invalid="true"]');
        const target = field ?? message;

        if (!target) {
            return;
        }

        for (let node = target.parentElement; node; node = node.parentElement) {
            if (node instanceof HTMLDetailsElement) {
                node.open = true;
            }
        }

        target.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        field?.focus({ preventScroll: true });
    });
}

function fieldOf(message: HTMLElement): HTMLElement | null | undefined {
    return (
        Array.from(document.querySelectorAll<HTMLElement>('[aria-describedby]')).find(
            (element) => message.id !== '' && (element.getAttribute('aria-describedby') ?? '').split(' ').includes(message.id),
        ) ?? message.parentElement?.querySelector<HTMLElement>('[aria-invalid="true"]')
    );
}
