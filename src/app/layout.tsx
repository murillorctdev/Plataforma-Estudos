import type { Metadata } from 'next';
import './globals.css';
import './cursinho.css';
import './loading-states.css';
import { siteConfig } from '@/config/site';
import type { CSSProperties } from 'react';
import 'katex/dist/katex.min.css';
import { ThemeProvider } from '@/components/ThemeContext';
import { AuthProvider } from '@/components/AuthContext';
import { UIProvider } from '@/contexts/UIContext';
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from 'next/font/google';

// Fontes variáveis: um arquivo cobre todos os pesos (este Turbopack recusa intervalos como '600 800').
// Títulos 600–800
const fontDisplay = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-display',
});
// Texto corrido 400–600
const fontBody = Instrument_Sans({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-body',
});
// Números (tabular-nums aplicado no CSS)
const fontMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-mono',
});

export const metadata: Metadata = {
  // Marca de autoria discreta (prova de cópia).
  other: { 'lmr': 'lmr-pe-4c81d2' },
  title: `${siteConfig.name} | Todas as disciplinas, um novo caminho`,
  description: siteConfig.description,
  metadataBase: new URL(process.env.NEXT_PUBLIC_URL || 'http://localhost:3001'),
  applicationName: siteConfig.name,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: siteConfig.name,
    description: siteConfig.description,
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('cursinho_theme') || localStorage.getItem('theme');
    var theme;
    if (saved === 'dark' || saved === 'light') {
      theme = saved;
    } else {
      theme = '${siteConfig.defaultTheme}';
    }
    var docEl = document.documentElement;
    docEl.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      docEl.classList.add('dark');
    } else {
      docEl.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-lmr="lmr-pe-4c81d2" suppressHydrationWarning data-scroll-behavior="smooth" className={`${fontDisplay.variable} ${fontBody.variable} ${fontMono.variable}`} style={{
      '--brand-primary': siteConfig.colors.primary,
      '--brand-hover': siteConfig.colors.primaryHover,
      '--brand-on-primary': siteConfig.colors.onPrimary,
      '--brand-dark-primary': siteConfig.colors.darkPrimary,
      '--brand-dark-on-primary': siteConfig.colors.darkOnPrimary,
      '--brand-bg': siteConfig.colors.background,
      '--brand-ink': siteConfig.colors.ink,
    } as CSSProperties}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <UIProvider>
              {children}
            </UIProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

