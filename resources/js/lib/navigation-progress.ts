import { router } from '@inertiajs/react';

const DELAY_MS = 250;
const TRICKLE_MS = 200;
const FADE_MS = 300;

/**
 * The top progress bar, in place of Inertia's: that one finishes or hides on
 * any visit's events, so a poll or a deferred-props request landing during a
 * navigation ended its bar early. This one follows only the visits that show
 * progress, each matched to its own finish.
 */
export function listenForNavigationProgress(): void {
    const bar = document.createElement('div');
    const usePopover = 'popover' in HTMLElement.prototype;

    bar.className = 'navigation-progress';
    bar.setAttribute('aria-hidden', 'true');

    if (usePopover) {
        bar.popover = 'manual';
    }

    document.body.append(bar);

    const pending = new Set<object>();
    let value = 0;
    let delay: number | undefined;
    let trickle: number | undefined;
    let fade: number | undefined;

    const set = (next: number) => {
        value = Math.min(next, 0.994);
        bar.style.transform = `scaleX(${value})`;
    };

    const start = () => {
        window.clearTimeout(fade);
        window.clearInterval(trickle);

        // Above any modal opened since: the top layer stacks in opening order.
        if (usePopover) {
            bar.hidePopover();
            bar.showPopover();
        }

        bar.classList.remove('is-done');
        bar.classList.add('is-active');
        set(0.08);
        trickle = window.setInterval(() => set(value + (value < 0.2 ? 0.1 : value < 0.5 ? 0.04 : value < 0.8 ? 0.02 : 0.005)), TRICKLE_MS);
    };

    const stop = (completed: boolean) => {
        window.clearTimeout(delay);
        window.clearInterval(trickle);

        if (!bar.classList.contains('is-active')) {
            return;
        }

        if (completed) {
            bar.style.transform = 'scaleX(1)';
        }

        bar.classList.add('is-done');
        fade = window.setTimeout(() => {
            bar.classList.remove('is-active', 'is-done');
            set(0);

            if (usePopover) {
                bar.hidePopover();
            }
        }, FADE_MS);
    };

    router.on('start', ({ detail: { visit } }) => {
        if (!visit.showProgress) {
            return;
        }

        pending.add(visit);

        if (pending.size === 1) {
            if (bar.classList.contains('is-active')) {
                start();
            } else {
                delay = window.setTimeout(start, DELAY_MS);
            }
        }
    });

    router.on('progress', ({ detail: { progress } }) => {
        if (pending.size > 0 && bar.classList.contains('is-active') && progress?.percentage) {
            set(Math.max(value, (progress.percentage / 100) * 0.9));
        }
    });

    router.on('finish', ({ detail: { visit } }) => {
        if (pending.delete(visit) && pending.size === 0) {
            stop(visit.completed);
        }
    });
}
