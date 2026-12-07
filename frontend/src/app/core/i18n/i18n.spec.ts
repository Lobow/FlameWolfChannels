import { describe, expect, it } from 'vitest';
import { detectSystemLanguage, interpolate } from './i18n.service';
import { DICTIONARIES, LANGUAGES } from './translations';

describe('detectSystemLanguage', () => {
  it.each([
    [['pt-BR'], 'pt-BR'],
    [['pt-PT', 'en'], 'pt-BR'],
    [['en-GB'], 'en-US'],
    [['de-DE', 'pt-BR'], 'pt-BR'],
    [['fr-FR'], 'en-US'],
    [[], 'en-US'],
  ])('%j -> %s', (preferred, expected) => {
    expect(detectSystemLanguage(preferred)).toBe(expected);
  });
});

describe('interpolate', () => {
  it('fills known placeholders and keeps unknown ones', () => {
    expect(interpolate('Conta "{name}" criada {x}', { name: 'Work' })).toBe('Conta "Work" criada {x}');
  });
});

describe('dictionaries', () => {
  const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

  it('every language has the same keys and placeholders as pt-BR', () => {
    const reference = DICTIONARIES['pt-BR'];
    for (const lang of LANGUAGES) {
      const dict = DICTIONARIES[lang];
      expect(Object.keys(dict).sort()).toEqual(Object.keys(reference).sort());
      for (const key of Object.keys(reference) as (keyof typeof reference)[]) {
        expect(placeholders(dict[key]), `${lang} ${key}`).toEqual(placeholders(reference[key]));
        expect(dict[key].trim(), `${lang} ${key}`).not.toBe('');
      }
    }
  });
});
