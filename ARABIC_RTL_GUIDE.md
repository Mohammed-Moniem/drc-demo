# Arabic & RTL Support Implementation Guide

## Overview

The DRC Sudan Payroll Management System now includes comprehensive Arabic language support with full Right-to-Left (RTL) layout capabilities. This document outlines the implementation details and usage guidelines.

## Features

### 1. **Bilingual Interface**
- Full English and Arabic translations
- Seamless language switching
- Persistent language preference (stored in KV)

### 2. **RTL Layout Support**
- Automatic layout direction switching
- Mirrored UI components for Arabic
- RTL-aware spacing and positioning
- Proper text alignment

### 3. **Localized Formatting**
- Numbers formatted according to locale
- Dates displayed in local format
- Currency values with proper symbols

## Architecture

### Translation System

**Location:** `src/lib/i18n.ts`

```typescript
// Translation structure
export const translations = {
  en: { /* English translations */ },
  ar: { /* Arabic translations */ }
};

// Get translation by key
getTranslation(lang: Language, key: string): string
```

### Language Context

**Location:** `src/hooks/useLanguage.tsx`

```typescript
const { language, setLanguage, t, isRTL } = useLanguage();

// Usage
<h1>{t('dashboard.title')}</h1>  // Translated text
<div className={cn("flex", isRTL && "flex-row-reverse")}>  // RTL-aware layout
```

### RTL Helpers

**Location:** `src/lib/rtl-helpers.ts`

Utility functions for RTL-aware styling:
- `rtlClass()` - Conditional class selection
- `rtlFlexClass()` - Flex direction reversal
- `rtlSpaceClass()` - Spacing direction swap
- `formatNumber()` - Locale-aware number formatting
- `formatCurrencyI18n()` - Currency formatting
- `formatDateI18n()` - Date formatting

## Implementation Details

### HTML & Document Setup

The root HTML element automatically updates based on language:

```typescript
// In App.tsx
useEffect(() => {
  document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  document.documentElement.lang = isRTL ? 'ar' : 'en';
}, [isRTL]);
```

### Font Support

**Arabic Font:** Noto Sans Arabic
**English Font:** Inter

Both fonts are loaded from Google Fonts in `index.html`.

CSS automatically applies the correct font based on direction:

```css
body {
  font-family: 'Inter', sans-serif;
}

[dir="rtl"] body {
  font-family: 'Noto Sans Arabic', 'Inter', sans-serif;
}
```

### Component Patterns

#### 1. Translated Text

```typescript
import { useLanguage } from '@/hooks/useLanguage';

function MyComponent() {
  const { t } = useLanguage();
  
  return <h1>{t('common.save')}</h1>;
}
```

#### 2. RTL-Aware Layout

```typescript
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

function MyComponent() {
  const { isRTL } = useLanguage();
  
  return (
    <div className={cn("flex items-center gap-2", isRTL && "flex-row-reverse")}>
      <Icon />
      <span>Text</span>
    </div>
  );
}
```

#### 3. Directional Spacing

```typescript
// Instead of fixed mr-2 or ml-2, use conditional classes
<Icon className={cn(isRTL ? "ml-2" : "mr-2")} />
```

#### 4. Language Switcher

```typescript
import { Translate } from '@phosphor-icons/react';

const toggleLanguage = () => {
  setLanguage(language === 'en' ? 'ar' : 'en');
};

<Button onClick={toggleLanguage}>
  <Translate size={18} />
  {language === 'en' ? 'العربية' : 'English'}
</Button>
```

## Translation Keys Structure

Translations are organized by feature area:

```
common.*        - Common UI elements (save, cancel, delete, etc.)
auth.*          - Authentication (login, logout, password, etc.)
nav.*           - Navigation menu items
dashboard.*     - Dashboard page
employees.*     - Employee management
payroll.*       - Payroll processing
reports.*       - Reports and analytics
support.*       - Support tickets
users.*         - User management
settings.*      - Application settings
```

### Example Translation Keys

```typescript
t('common.save')              // "Save" / "حفظ"
t('auth.login')               // "Login" / "تسجيل الدخول"
t('employees.addEmployee')    // "Add Employee" / "إضافة موظف"
t('payroll.grossPay')         // "Gross Pay" / "الراتب الإجمالي"
```

## Adding New Translations

To add a new translated string:

1. Add to both `en` and `ar` objects in `src/lib/i18n.ts`
2. Use dot notation for nested keys
3. Follow existing naming conventions

```typescript
export const translations = {
  en: {
    myFeature: {
      newKey: 'English Text',
    }
  },
  ar: {
    myFeature: {
      newKey: 'النص العربي',
    }
  }
};
```

## View Switcher Component

A reusable component for switching between card and table views:

**Location:** `src/components/ui/view-switcher.tsx`

```typescript
<ViewSwitcher 
  view={currentView} 
  onViewChange={setCurrentView} 
/>
```

This component is automatically RTL-aware and translated.

## Best Practices

### 1. Always Use Translation Hook

❌ **Bad:**
```typescript
<h1>Dashboard</h1>
```

✅ **Good:**
```typescript
const { t } = useLanguage();
<h1>{t('dashboard.title')}</h1>
```

### 2. RTL-Aware Flex Layouts

❌ **Bad:**
```typescript
<div className="flex items-center">
  <Icon />
  <span>Text</span>
</div>
```

✅ **Good:**
```typescript
const { isRTL } = useLanguage();
<div className={cn("flex items-center", isRTL && "flex-row-reverse")}>
  <Icon />
  <span>Text</span>
</div>
```

### 3. Directional Spacing

❌ **Bad:**
```typescript
<Icon className="mr-2" />
```

✅ **Good:**
```typescript
const { isRTL } = useLanguage();
<Icon className={cn(isRTL ? "ml-2" : "mr-2")} />
```

### 4. Fixed Positioning

❌ **Bad:**
```typescript
<div className="fixed left-4 top-4">
```

✅ **Good:**
```typescript
const { isRTL } = useLanguage();
<div className={cn("fixed top-4", isRTL ? "right-4" : "left-4")}>
```

## Testing

### Test Different Languages

1. Use the language switcher in the sidebar (when logged in)
2. Use the language switcher on the login page (when logged out)
3. Verify all text is translated
4. Check layout doesn't break

### Test RTL Layout

1. Switch to Arabic
2. Verify:
   - Text flows right-to-left
   - Icons and text are properly mirrored
   - Spacing is correct
   - Menus open in the correct direction
   - Modals/dialogs are centered properly
   - Tables scroll correctly

### Test Locale Formatting

1. Check number formatting (Arabic uses Eastern Arabic numerals in some contexts)
2. Verify date formatting follows locale conventions
3. Confirm currency symbols display correctly

## Browser Support

RTL support works in all modern browsers:
- Chrome/Edge (Chromium)
- Firefox
- Safari

The `dir="rtl"` attribute is well-supported across all platforms.

## Performance Considerations

- Translations are loaded once at startup (no dynamic imports)
- Language preference is persisted in KV storage
- No page reload required when switching languages
- RTL calculations are done via CSS (no JavaScript overhead)

## Future Enhancements

Potential improvements for future iterations:

1. **Numeric Display Options**
   - Toggle between Western (0-9) and Eastern Arabic (٠-٩) numerals
   
2. **Bidirectional Text**
   - Enhanced support for mixed LTR/RTL content
   - Proper handling of English words in Arabic sentences
   
3. **Locale-Specific Formats**
   - Configurable date/time formats
   - Custom currency display options

4. **Translation Management**
   - External translation file loading
   - Translation management UI
   - Crowdsourced translation support

## Troubleshooting

### Issue: Layout breaks in RTL mode

**Solution:** Check for hardcoded directional classes (`left-*`, `right-*`, `ml-*`, `mr-*`) and make them conditional based on `isRTL`.

### Issue: Icons not mirroring

**Solution:** Some icons need explicit mirroring. Add `transform: scaleX(-1)` for RTL:

```typescript
<Icon className={cn(isRTL && "scale-x-[-1]")} />
```

### Issue: Text not translating

**Solution:** 
1. Verify the translation key exists in `i18n.ts`
2. Check you're using the `t()` function from `useLanguage()` hook
3. Ensure the key path is correct (use dot notation)

### Issue: Language preference not persisting

**Solution:** The `useKV` hook should automatically persist. Check:
1. KV storage is working
2. The key 'app-language' is not conflicting
3. Browser storage is not disabled

## Summary

The Arabic/RTL implementation provides:
- ✅ Complete bilingual support (English/Arabic)
- ✅ Automatic RTL layout transformation
- ✅ Persistent language preferences
- ✅ Locale-aware formatting
- ✅ Accessible language switching
- ✅ No performance overhead
- ✅ Maintainable translation system

This implementation follows web standards and best practices for internationalization and bidirectional text support.
