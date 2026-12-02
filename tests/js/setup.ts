import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import { setTranslations } from '@/lib/i18n';

// jsdom has no modal dialogs: open/close toggle the attribute, as a browser would.
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
};

afterEach(() => {
    cleanup();
    setTranslations('en', {});
});
