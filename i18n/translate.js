import en from './en.js';
import fr from './fr.js';

// Pure translation functions (no React), so logic tests can use them.

export const LANGUAGES = ['en', 'fr'];
const STRINGS = { en, fr };

// translate('en', 'avail.count', { n: 3 }) -> "3 beds open"
// Plurals: if params.n is given, tries "<key>.one" / "<key>.other" first.
// Missing in the chosen language -> English -> the key itself.
export function translate(lang, key, params = {}) {
    const table = STRINGS[lang] || en;
    let k = key;
    if (params.n !== undefined) {
        const pluralKey = `${key}.${params.n === 1 ? 'one' : 'other'}`;
        if (table[pluralKey] !== undefined || en[pluralKey] !== undefined) k = pluralKey;
    }
    let text = table[k] ?? en[k] ?? key;
    return text.replace(/\{(\w+)\}/g, (_, name) => params[name] ?? `{${name}}`);
}

// Is there text for this key (in this language or English)?
export const hasText = (lang, key) => (STRINGS[lang] || en)[key] !== undefined || en[key] !== undefined;

// Turns a { key, params, listKeys? } message from logic/matching.js into text.
export function describe(lang, message) {
    if (!message) return '';
    if (typeof message === 'string') return message;
    const params = { ...(message.params || {}) };
    for (const [k, v] of Object.entries(params)) {
        if (v && typeof v === 'object' && v.key) params[k] = describe(lang, v);
    }
    if (message.listKeys) params.list = message.listKeys.map(k => translate(lang, k)).join(', ');
    return translate(lang, message.key, params);
}

// Full text for a bed badge, e.g. "3 beds open (updated 25 min ago)".
export function describeAvailability(lang, avail, now = Date.now()) {
    if (!avail?.msg) return '';
    let text = describe(lang, avail.msg);
    if (avail.updatedAt) {
        const mins = Math.max(0, Math.round((now - avail.updatedAt) / 60000));
        const ago = mins < 1 ? translate(lang, 'time.justNow')
            : mins < 60 ? translate(lang, 'time.min', { n: mins })
            : translate(lang, 'time.hr', { n: Math.round(mins / 60) });
        text += ' ' + translate(lang, 'avail.updated', { ago });
    }
    return text;
}

// Has this language got its own text yet (beyond the language names)?
export const isTranslated = lang => lang === 'en' || Object.keys(STRINGS[lang] || {}).length > 10;

