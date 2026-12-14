import { listenForNavigationProgress } from '@/lib/navigation-progress';

const visit = (showProgress: boolean) => ({ showProgress, completed: true });
const fire = (type: 'start' | 'finish', detail: ReturnType<typeof visit>) =>
    document.dispatchEvent(new CustomEvent(`inertia:${type}`, { detail: { visit: detail } }));

describe('navigation progress', () => {
    let bar: HTMLElement;

    beforeAll(() => {
        listenForNavigationProgress();
        bar = document.querySelector('.navigation-progress')!;
    });

    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('shows for a slow navigation, even when a background visit finishes during it', () => {
        const navigation = visit(true);
        const poll = visit(false);

        fire('start', poll);
        fire('start', navigation);
        vi.advanceTimersByTime(300);
        expect(bar).toHaveClass('is-active');

        fire('finish', poll);
        expect(bar).not.toHaveClass('is-done');

        fire('finish', navigation);
        expect(bar).toHaveClass('is-done');

        vi.advanceTimersByTime(300);
        expect(bar).not.toHaveClass('is-active');
    });

    it('never shows for a background visit or a fast navigation', () => {
        const poll = visit(false);
        const navigation = visit(true);

        fire('start', poll);
        vi.advanceTimersByTime(300);
        expect(bar).not.toHaveClass('is-active');
        fire('finish', poll);

        fire('start', navigation);
        vi.advanceTimersByTime(100);
        fire('finish', navigation);
        vi.advanceTimersByTime(300);
        expect(bar).not.toHaveClass('is-active');
    });
});
