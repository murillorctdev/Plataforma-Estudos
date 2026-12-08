import type { Metadata, Viewport } from 'next';
import './globals.css';
import './cursinho.css';
import './loading-states.css';
import '@/components/ui/ui.css';
import { siteConfig } from '@/config/site';
import 'katex/dist/katex.min.css';
import { ThemeProvider } from '@/components/ThemeContext';
import { AuthProvider } from '@/components/AuthContext';
import { UIProvider } from '@/contexts/UIContext';
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import { themeInitScript, DEFAULT_THEME, THEME_PAPER } from '@/lib/theme';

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

export const viewport: Viewport = {
  // Deixa a barra inferior da área do aluno usar env(safe-area-inset-*).
  viewportFit: "cover",
};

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      data-lmr="lmr-pe-4c81d2"
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${fontDisplay.variable} ${fontBody.variable} ${fontMono.variable}`}
    >
      <head>
        <meta name="theme-color" content={THEME_PAPER[DEFAULT_THEME]} />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <AuthProvider>
          <ThemeProvider>
            <UIProvider>
              {children}
            </UIProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

