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

    requestAnimationFrame(() => {
        const field = document.querySelector<HTMLElement>('[aria-invalid="true"]');

        if (!field) {
            return;
        }

        for (let node = field.parentElement; node; node = node.parentElement) {
            if (node instanceof HTMLDetailsElement) {
                node.open = true;
            }
        }

        field.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        field.focus({ preventScroll: true });
    });
}
