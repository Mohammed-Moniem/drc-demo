import { createContext, useContext, ReactNode } from 'react';
import { useKV } from '@github/spark/hooks';
import type { Language } from '@/lib/i18n';
import { getTranslation } from '@/lib/i18n';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useKV<Language>('app-language', 'en');

  const t = (key: string) => getTranslation(language || 'en', key);
  const isRTL = (language || 'en') === 'ar';

  return (
    <LanguageContext.Provider value={{ language: language || 'en', setLanguage, t, isRTL }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
