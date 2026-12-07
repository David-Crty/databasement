import { __, chooseSegment, setTranslations, trans_choice } from '@/lib/i18n';

describe('__', () => {
    it('falls back to the key, which is the English text', () => {
        expect(__('Save')).toBe('Save');
    });

    it('translates and replaces placeholders in every case', () => {
        setTranslations('fr', { 'Hello :name': 'Bonjour :name, :NAME, :Name' });

        expect(__('Hello :name', { name: 'david' })).toBe('Bonjour david, DAVID, David');
    });

    it('replaces the longest placeholder first', () => {
        expect(__(':count of :counter', { count: 1, counter: 9 })).toBe('1 of 9');
    });
});

describe('trans_choice', () => {
    it('picks the plural form and fills :count', () => {
        expect(trans_choice(':count agent needs an update|:count agents need an update', 1)).toBe('1 agent needs an update');
        expect(trans_choice(':count agent needs an update|:count agents need an update', 3)).toBe('3 agents need an update');
    });

    it('applies the English plural rule to an untranslated key', () => {
        setTranslations('zh_CN', {});

        expect(trans_choice(':count agent needs an update|:count agents need an update', 2)).toBe('2 agents need an update');
    });

    it('honours explicit ranges', () => {
        const line = '{0} None|[1,19] Some|[20,*] Many';

        expect(chooseSegment(line, 0, 'en')).toBe('None');
        expect(chooseSegment(line, 5, 'en')).toBe('Some');
        expect(chooseSegment(line, 40, 'en')).toBe('Many');
    });

    it('follows the locale plural rule', () => {
        expect(chooseSegment('one|many', 0, 'fr')).toBe('one');
        expect(chooseSegment('one|many', 0, 'en')).toBe('many');
        expect(chooseSegment('one|many', 5, 'zh_CN')).toBe('one');
    });
});
