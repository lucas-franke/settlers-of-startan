import { createContext, useCallback, useContext } from 'react';
import { board } from './board';
import { build } from './build';
import { common } from './common';
import { controls } from './controls';

export type Lang = 'de' | 'en';

const areas = { common, controls, build, board };
type Areas = typeof areas;

export type TKey = { [A in keyof Areas]: `${A}.${keyof Areas[A]['de'] & string}` }[keyof Areas];
export type TVars = Record<string, string | number>;
export type Translate = (key: TKey, vars?: TVars) => string;

export function translate(lang: Lang, key: TKey, vars?: TVars): string {
  const dot = key.indexOf('.');
  const dictionary: Record<string, string> = areas[key.slice(0, dot) as keyof Areas][lang];
  const text = dictionary[key.slice(dot + 1)] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => String(vars[name] ?? match)) : text;
}

export function detectLang(): Lang {
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en';
}

export const LangContext = createContext<Lang>('de');

export function useT(): Translate {
  const lang = useContext(LangContext);
  return useCallback((key, vars) => translate(lang, key, vars), [lang]);
}
