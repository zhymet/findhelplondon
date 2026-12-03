import { createContext, useContext } from 'react';

import { describe, translate } from './translate.js';

export * from './translate.js';

export const LanguageContext = createContext({ lang: 'en', setLang: () => {} });

// In a component: const t = useT(); t('home.needHelp')
export function useT() {
    const { lang } = useContext(LanguageContext);
    return (key, params) => translate(lang, key, params);
}

// In a component: const tx = useTx(); tx(flag)
export function useTx() {
    const { lang } = useContext(LanguageContext);
    return message => describe(lang, message);
}

export function useLang() {
    return useContext(LanguageContext);
}
