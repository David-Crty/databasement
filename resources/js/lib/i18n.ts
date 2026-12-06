/**
 * Laravel's `__()` and `trans_choice()` for the React app, reading the same
 * `lang/{locale}.json` files. The names are kept so the string exporter
 * (`make update-translation`) finds the keys in TSX as it does in PHP.
 */

type Replacements = Record<string, string | number>;

const loaders = import.meta.glob<Record<string, string>>(
    ['../../../lang/*.json', '!../../../lang/en.json', '!../../../lang/persistent-strings.json'],
    { import: 'default' },
);

let currentLocale = 'en';
let translations: Record<string, string> = {};

/**
 * Load the locale's strings before the first render. English needs no file:
 * the keys are the English text.
 */
export async function loadTranslations(locale: string): Promise<void> {
    const loader = loaders[`../../../lang/${locale}.json`];

    setTranslations(locale, loader ? await loader() : {});
}

export function setTranslations(locale: string, strings: Record<string, string>): void {
    currentLocale = locale;
    translations = strings;
}

export function __(key: string, replace: Replacements = {}): string {
    return makeReplacements(translations[key] || key, replace);
}

export function trans_choice(key: string, count: number, replace: Replacements = {}): string {
    const translated = translations[key];
    const line = translated || key;

    return makeReplacements(chooseSegment(line, count, translated ? currentLocale : 'en'), { count, ...replace });
}

/**
 * `:name`, `:Name` and `:NAME`, longest key first, as Laravel's strtr() does.
 */
function makeReplacements(line: string, replace: Replacements): string {
    const pairs: Record<string, string> = {};

    for (const [key, raw] of Object.entries(replace)) {
        const value = String(raw);
        pairs[`:${key.charAt(0).toUpperCase()}${key.slice(1)}`] = value.charAt(0).toUpperCase() + value.slice(1);
        pairs[`:${key.toUpperCase()}`] = value.toUpperCase();
        pairs[`:${key}`] = value;
    }

    const keys = Object.keys(pairs).sort((a, b) => b.length - a.length);

    if (keys.length === 0) {
        return line;
    }

    const pattern = new RegExp(keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');

    return line.replace(pattern, (match) => pairs[match] ?? match);
}

const CONDITION = /^[{[]([^[\]{}]*)[}\]]([\s\S]*)/;

/**
 * Laravel's MessageSelector: explicit `{n}` / `[a,b]` / `[a,*]` segments first,
 * then the locale's plural rule.
 */
export function chooseSegment(line: string, count: number, locale: string): string {
    const segments = line.split('|');

    for (const segment of segments) {
        const match = CONDITION.exec(segment);

        if (!match) {
            continue;
        }

        const condition = match[1] ?? '';
        const value = match[2] ?? '';

        if (condition.includes(',')) {
            const [from = '', to = ''] = condition.split(',', 2);

            if (to === '*' && count >= Number(from)) {
                return value.trim();
            }

            if (from === '*' && count <= Number(to)) {
                return value.trim();
            }

            if (count >= Number(from) && count <= Number(to)) {
                return value.trim();
            }
        } else if (Number(condition) === count) {
            return value.trim();
        }
    }

    const stripped = segments.map((segment) => segment.replace(/^[{[]([^[\]{}]*)[}\]]/, ''));
    const index = pluralIndex(locale, count);

    return (stripped.length === 1 ? stripped[0] : (stripped[index] ?? stripped[0])) ?? '';
}

function pluralIndex(locale: string, count: number): number {
    const language = locale.replace('-', '_');
    const base = language.split('_')[0] ?? language;

    if (['zh', 'ja', 'ko', 'th', 'vi', 'id', 'ms', 'tr', 'fa'].includes(base)) {
        return 0;
    }

    if (['fr', 'pt_BR'].includes(language) || base === 'fr') {
        return count === 0 || count === 1 ? 0 : 1;
    }

    return count === 1 ? 0 : 1;
}
