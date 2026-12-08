// Temas visuais do Seu Cursinho. Compartilhado entre cliente, servidor e o script inline do layout.
export const THEMES = ['caderno', 'lousa', 'madrugada', 'foco'] as const;
export type ThemeName = (typeof THEMES)[number];
export type ThemePreference = ThemeName | 'sistema';

export const THEME_PREFERENCES: readonly ThemePreference[] = [...THEMES, 'sistema'];
export const DEFAULT_THEME: ThemeName = 'caderno';
/** Tema escuro usado quando a preferência é "sistema" e o aparelho está no escuro. */
export const SYSTEM_DARK_THEME: ThemeName = 'lousa';
export const DARK_THEMES: readonly ThemeName[] = ['lousa', 'madrugada'];
export const THEME_STORAGE_KEY = 'cursinho_theme';

/** Fundo (--paper) de cada tema, para <meta name="theme-color"> (barra do navegador no celular). */
export const THEME_PAPER: Record<ThemeName, string> = {
  caderno: '#F7F4EC',
  lousa: '#0E1A17',
  madrugada: '#0F1115',
  foco: '#FFFFFF',
};

export const THEME_LABELS: Record<ThemePreference, string> = {
  caderno: 'Caderno',
  lousa: 'Lousa',
  madrugada: 'Madrugada',
  foco: 'Foco (alto contraste)',
  sistema: 'Igual ao sistema',
};

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);
}

/** Converte valores antigos ("light"/"dark") e lixo para uma preferência válida. */
export function normalizePreference(value: unknown): ThemePreference | null {
  if (value === 'light') return 'caderno';
  if (value === 'dark') return 'lousa';
  return isThemePreference(value) ? value : null;
}

export function resolveTheme(pref: ThemePreference, systemDark: boolean): ThemeName {
  if (pref === 'sistema') return systemDark ? SYSTEM_DARK_THEME : DEFAULT_THEME;
  return pref;
}

/**
 * Script que roda no <head> antes da hidratação, para a página já nascer no tema certo.
 * Mantém a classe .dark para os CSS antigos que ainda dependem dela.
 */
export const themeInitScript = `(function(){try{
var k=${JSON.stringify(THEME_STORAGE_KEY)},p=localStorage.getItem(k)||localStorage.getItem('theme');
if(p==='light')p='caderno';else if(p==='dark')p='lousa';
var ok=${JSON.stringify(THEME_PREFERENCES)};if(ok.indexOf(p)<0)p=${JSON.stringify(DEFAULT_THEME)};
var t=p==='sistema'?(matchMedia('(prefers-color-scheme: dark)').matches?${JSON.stringify(SYSTEM_DARK_THEME)}:${JSON.stringify(DEFAULT_THEME)}):p;
var d=document.documentElement,dark=${JSON.stringify(DARK_THEMES)}.indexOf(t)>=0;
d.setAttribute('data-theme',t);d.classList.toggle('dark',dark);d.style.colorScheme=dark?'dark':'light';
var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',${JSON.stringify(THEME_PAPER)}[t]);
}catch(e){}})();`;
