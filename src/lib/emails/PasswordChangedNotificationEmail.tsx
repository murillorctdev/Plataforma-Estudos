
import { siteConfig } from '@/config/site';
import React from 'react';

interface PasswordChangedNotificationEmailProps {
  nome: string;
  dataHora?: string;
}

export function PasswordChangedNotificationEmail({ nome, dataHora }: PasswordChangedNotificationEmailProps) {
  const dataFormatada = dataHora || new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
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
                      ✅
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
                Senha alterada com sucesso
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
                Confirmamos que a senha da sua conta na plataforma <strong style={{ color: '#1f2937', fontWeight: 600 }}>{siteConfig.name}</strong> foi atualizada com sucesso.
              </p>

              {/* Caixa de destaque com data/hora */}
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
                  Alteração realizada em: <strong style={{ color: '#1f2937', fontWeight: 600 }}>{dataFormatada}</strong> (horário de Brasília).
                </p>
              </div>

              {/* Caixa de aviso de segurança (amarelo suave) */}
              <div
                style={{
                  backgroundColor: '#fffbeb',
                  borderRadius: '8px',
                  padding: '12px 16px',
                  margin: '0 0 10px 0',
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
                  ⚠️ <strong>Não reconhece esta alteração?</strong> Se você não realizou esta troca de senha, entre em contato imediatamente com o nosso suporte para proteger sua conta.
                </p>
              </div>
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
