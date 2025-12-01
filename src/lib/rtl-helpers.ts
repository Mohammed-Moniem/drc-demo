import { cn } from './utils';

export function rtlClass(isRTL: boolean, ltrClass: string, rtlClass: string = '') {
  return isRTL && rtlClass ? rtlClass : ltrClass;
}

export function rtlFlexClass(isRTL: boolean, baseClasses: string = '') {
  return cn(baseClasses, isRTL && 'flex-row-reverse');
}

export function rtlSpaceClass(isRTL: boolean, baseClasses: string = '') {
  const classes = baseClasses.split(' ');
  const rtlClasses = classes.map(cls => {
    if (cls.startsWith('ml-')) return cls.replace('ml-', 'mr-');
    if (cls.startsWith('mr-')) return cls.replace('mr-', 'ml-');
    if (cls.startsWith('pl-')) return cls.replace('pl-', 'pr-');
    if (cls.startsWith('pr-')) return cls.replace('pr-', 'pl-');
    if (cls.startsWith('left-')) return cls.replace('left-', 'right-');
    if (cls.startsWith('right-')) return cls.replace('right-', 'left-');
    if (cls.includes('text-left')) return cls.replace('text-left', 'text-right');
    if (cls.includes('text-right')) return cls.replace('text-right', 'text-left');
    return cls;
  });
  return isRTL ? rtlClasses.join(' ') : baseClasses;
}

export function formatNumber(value: number, locale: 'en' | 'ar' = 'en'): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(value);
}

export function formatCurrencyI18n(value: number, currency: string = 'SDG', locale: 'en' | 'ar' = 'en'): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDateI18n(date: Date | string, locale: 'en' | 'ar' = 'en'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(dateObj);
}
