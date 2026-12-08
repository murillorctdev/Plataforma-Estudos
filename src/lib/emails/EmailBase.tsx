
import { siteConfig } from '@/config/site';
import React from 'react';

export const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
export const MONO = "'JetBrains Mono', 'Courier New', monospace";

export const baseUrl = () => process.env.NEXT_PUBLIC_URL || 'http://localhost:3001';

/** Moldura dos e-mails da conta (recibo, vencimento): cabeçalho escuro, corpo claro e rodapé. */
export function EmailBase({ children, rodape }: { children: React.ReactNode; rodape: string }) {
  return (
    <div style={{ backgroundColor: '#E9E8E2', fontFamily: SANS, color: '#14151A', margin: 0, padding: '28px 12px' }}>
      <meta name="color-scheme" content="light" />
      <meta name="supported-color-schemes" content="light" />
      <table align="center" border={0} cellPadding={0} cellSpacing={0} width="100%" style={{ maxWidth: '560px', backgroundColor: '#ffffff', borderRadius: '16px', overflow: 'hidden', border: '1px solid #E4E3DC' }}>
        <tbody>
          <tr>
            <td style={{ backgroundColor: '#10121A', padding: '20px 28px', color: '#F5F5F2', fontSize: '17px', fontWeight: 700 }}>{siteConfig.name}</td>
          </tr>
          <tr>
            <td style={{ padding: '28px' }}>{children}</td>
          </tr>
          <tr>
            <td style={{ padding: '18px 28px', backgroundColor: '#F5F4EF', borderTop: '1px solid #E4E3DC', fontSize: '12px', lineHeight: '1.6', color: '#6B6D78' }}>
              {rodape}
              <br />© {new Date().getFullYear()} {siteConfig.name}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function BotaoEmail({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <table align="center" border={0} cellPadding={0} cellSpacing={0} style={{ margin: '0 auto 22px auto', width: '100%' }}>
      <tbody>
        <tr>
          <td align="center" style={{ backgroundColor: '#C9A227', borderRadius: '11px' }}>
            <a href={href} target="_blank" rel="noopener noreferrer" style={{ display: 'block', padding: '14px', color: '#10121A', fontSize: '16px', fontWeight: 600, textDecoration: 'none' }}>
              {children}
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export const Etiqueta = ({ children }: { children: React.ReactNode }) => (
  <div style={{ color: '#A8791A', fontFamily: MONO, fontSize: '11px', letterSpacing: '1.4px', textTransform: 'uppercase' }}>{children}</div>
);

export const Titulo = ({ children }: { children: React.ReactNode }) => (
  <h1 style={{ margin: '8px 0 12px 0', fontSize: '24px', lineHeight: '1.25', letterSpacing: '-0.3px', fontWeight: 700, color: '#14151A' }}>{children}</h1>
);

export const Texto = ({ children }: { children: React.ReactNode }) => (
  <p style={{ margin: '0 0 22px 0', fontSize: '15px', lineHeight: '1.6', color: '#4a4c57' }}>{children}</p>
);
