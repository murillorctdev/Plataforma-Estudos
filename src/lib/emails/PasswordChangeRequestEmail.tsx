
import { siteConfig } from '@/config/site';
import React from 'react';

interface PasswordChangeRequestEmailProps {
  nome: string;
  confirmUrl: string;
}

export function PasswordChangeRequestEmail({ nome, confirmUrl }: PasswordChangeRequestEmailProps) {
  const currentYear = new Date().getFullYear();

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        color: '#1f2937',
        margin: '0',
        padding: '32px 12px',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      <meta name="color-scheme" content="light" />
      <meta name="supported-color-schemes" content="light" />

      <table
        align="center"
        border={0}
        cellPadding={0}
        cellSpacing={0}
        width="100%"
        style={{
          maxWidth: '520px',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid #e5e7eb',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
        }}
      >
        <tbody>
          {/* Header */}
          <tr>
            <td
              style={{
                backgroundColor: '#7c3aed',
                padding: '28px 24px',
                textAlign: 'center',
              }}
            >
              <table align="center" border={0} cellPadding={0} cellSpacing={0} style={{ margin: '0 auto 12px auto' }}>
                <tbody>
                  <tr>
                    <td
                      align="center"
                      valign="middle"
                      style={{
                        width: '44px',
                        height: '44px',
                        backgroundColor: 'rgba(255, 255, 255, 0.15)',
                        borderRadius: '50%',
                        fontSize: '20px',
                        lineHeight: '44px',
                        textAlign: 'center',
                      }}
                    >
                      🔒
                    </td>
                  </tr>
                </tbody>
              </table>

              <h1
                style={{
                  color: '#ffffff',
                  fontSize: '18px',
                  fontWeight: 500,
                  margin: '0 0 4px 0',
                  letterSpacing: '-0.2px',
                }}
              >
                {siteConfig.name}
              </h1>
              <p
                style={{
                  color: 'rgba(255, 255, 255, 0.85)',
                  fontSize: '13px',
                  margin: 0,
                  fontWeight: 400,
                }}
              >
                Solicitação de troca de senha
              </p>
            </td>
          </tr>

          {/* Body */}
          <tr>
            <td style={{ padding: '28px 24px' }}>
              <h2
                style={{
                  color: '#1f2937',
                  fontSize: '16px',
                  fontWeight: 500,
                  margin: '0 0 14px 0',
                }}
              >
                Olá, {nome}!
              </h2>

              <p
                style={{
                  color: '#6b7280',
                  fontSize: '14px',
                  lineHeight: '1.6',
                  margin: '0 0 20px 0',
                }}
              >
                Recebemos uma solicitação para alterar a senha da sua conta na plataforma <strong style={{ color: '#1f2937', fontWeight: 600 }}>{siteConfig.name}</strong>.
              </p>

              {/* Caixa de destaque */}
              <div
                style={{
                  backgroundColor: '#f9fafb',
                  borderRadius: '0 6px 6px 0',
                  borderLeft: '3px solid #7c3aed',
                  padding: '14px 16px',
                  margin: '0 0 24px 0',
                }}
              >
                <p
                  style={{
                    color: '#374151',
                    fontSize: '13px',
                    lineHeight: '1.6',
                    margin: 0,
                  }}
                >
                  Para definir sua nova senha, clique no botão abaixo. Este link é válido por <strong style={{ color: '#1f2937', fontWeight: 600 }}>30 minutos</strong>.
                </p>
              </div>

              {/* Botão CTA */}
              <table align="center" border={0} cellPadding={0} cellSpacing={0} style={{ margin: '0 auto 24px auto' }}>
                <tbody>
                  <tr>
                    <td align="center">
                      <a
                        href={confirmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-block',
                          backgroundColor: '#7c3aed',
                          color: '#ffffff',
                          fontSize: '14px',
                          fontWeight: 500,
                          textDecoration: 'none',
                          padding: '12px 28px',
                          borderRadius: '8px',
                        }}
                      >
                        Redefinir Senha
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Caixa de aviso de segurança (amarelo suave) */}
              <div
                style={{
                  backgroundColor: '#fffbeb',
                  borderRadius: '8px',
                  padding: '12px 16px',
                  margin: '0 0 20px 0',
                }}
              >
                <p
                  style={{
                    color: '#92400e',
                    fontSize: '12px',
                    lineHeight: '1.5',
                    margin: 0,
                  }}
                >
                  ⚠️ <strong>Não solicitou esta troca?</strong> Ignore este e-mail com segurança. Sua senha permanecerá inalterada e sua conta continua protegida.
                </p>
              </div>

              {/* Fallback link */}
              <p
                style={{
                  color: '#9ca3af',
                  fontSize: '11px',
                  lineHeight: '1.5',
                  margin: 0,
                  wordBreak: 'break-all',
                }}
              >
                Se o botão não funcionar, copie e cole este link no seu navegador:<br />
                <a href={confirmUrl} style={{ color: '#7c3aed', textDecoration: 'underline' }}>
                  {confirmUrl}
                </a>
              </p>
            </td>
          </tr>

          {/* Footer */}
          <tr>
            <td
              style={{
                borderTop: '1px solid #f0f0f0',
                padding: '16px 24px',
                textAlign: 'center',
                backgroundColor: '#ffffff',
              }}
            >
              <p style={{ color: '#9ca3af', fontSize: '11px', lineHeight: '1.5', margin: '0 0 4px 0' }}>
                Se precisar de ajuda, fale com nosso suporte.
              </p>
              <p style={{ color: '#9ca3af', fontSize: '11px', lineHeight: '1.5', margin: 0 }}>
                © {currentYear} {siteConfig.name}. Todos os direitos reservados.
              </p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
