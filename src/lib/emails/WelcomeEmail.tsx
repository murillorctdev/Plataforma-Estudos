
import { siteConfig } from '@/config/site';
import React from 'react';

interface WelcomeEmailProps {
  nome: string;
}

export function WelcomeEmail({ nome }: WelcomeEmailProps) {
  const baseUrl = process.env.NEXT_PUBLIC_URL || 'http://localhost:3001';
  const currentYear = new Date().getFullYear();

  return (
    <div
      className="email-bg"
      style={{
        margin: 0,
        padding: '32px 16px',
        backgroundColor: '#0a0a0a',
        fontFamily: "Arial, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, sans-serif",
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      <meta name="color-scheme" content="dark light" />
      <meta name="supported-color-schemes" content="dark light" />
      <style
        dangerouslySetInnerHTML={{
          __html: `
            body { margin:0; padding:0; background-color:#0a0a0a; }
            .email-bg { background-color:#0a0a0a; padding:32px 16px; }
            .card { background-color:#161616; border-radius:12px; overflow:hidden; border:1px solid #2a2a2a; }
            .header { background-color:#000000; padding:36px 24px; text-align:center; border-bottom:1px solid #2a2a2a; }
            .header .badge { width:56px; height:56px; border-radius:50%; background-color:#f5b400; display:inline-flex; align-items:center; justify-content:center; font-size:26px; margin-bottom:14px; }
            .header h1 { color:#ffffff; font-family:Arial, sans-serif; font-size:22px; margin:0 0 6px 0; }
            .header p { color:#f5b400; font-family:Arial, sans-serif; font-size:14px; margin:0; }
            .body-content { padding:32px 28px; font-family:Arial, sans-serif; color:#eaeaea; }
            .body-content h2 { font-size:18px; margin:0 0 14px 0; color:#ffffff; }
            .body-content p { font-size:14px; line-height:1.6; color:#bbbbbb; margin:0 0 20px 0; }
            .feature-box { background-color:#1f1a08; border-left:3px solid #f5b400; border-radius:6px; padding:16px 18px; margin-bottom:24px; }
            .feature-box strong { color:#ffffff; font-size:14px; }
            .feature-box ul { margin:10px 0 0 0; padding-left:18px; }
            .feature-box li { font-size:13.5px; color:#d8d8d8; margin-bottom:6px; line-height:1.5; }
            .cta-wrap { text-align:center; margin-bottom:24px; }
            .cta-button { display:inline-block; background-color:#f5b400; color:#111111 !important; font-family:Arial, sans-serif; font-weight:bold; font-size:14.5px; text-decoration:none; padding:14px 32px; border-radius:8px; }
            .tip-box { background-color:#1f1a08; border:1px solid #4a3d10; border-radius:6px; padding:14px 16px; font-family:Arial, sans-serif; font-size:13px; color:#e0c878; }
            .footer { text-align:center; padding:20px; font-family:Arial, sans-serif; font-size:12px; color:#777777; }

            @media (prefers-color-scheme: light) {
              .email-bg { background-color:#f0f0f0 !important; }
              .card { background-color:#ffffff !important; border-color:#e5e5e5 !important; }
              .header { background-color:#111111 !important; border-color:#111111 !important; }
              .body-content { color:#1a1a1a !important; }
              .body-content h2 { color:#111111 !important; }
              .body-content p { color:#444444 !important; }
              .feature-box { background-color:#fdf6e3 !important; }
              .feature-box strong { color:#111111 !important; }
              .feature-box li { color:#333333 !important; }
              .tip-box { background-color:#fff9e6 !important; border-color:#f5e0a3 !important; color:#6b5b1e !important; }
              .footer { color:#999999 !important; }
            }
          `,
        }}
      />

      <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} border={0}>
        <tbody>
          <tr>
            <td align="center">
              <table
                role="presentation"
                width="480"
                cellPadding={0}
                cellSpacing={0}
                border={0}
                className="card"
                style={{
                  maxWidth: '480px',
                  width: '100%',
                  backgroundColor: '#161616',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  border: '1px solid #2a2a2a',
                }}
              >
                <tbody>
                  <tr>
                    <td
                      className="header"
                      style={{
                        backgroundColor: '#000000',
                        padding: '36px 24px',
                        textAlign: 'center',
                        borderBottom: '1px solid #2a2a2a',
                      }}
                    >
                      <table align="center" border={0} cellPadding={0} cellSpacing={0} style={{ margin: '0 auto 14px auto' }}>
                        <tbody>
                          <tr>
                            <td
                              align="center"
                              valign="middle"
                              className="badge"
                              style={{
                                width: '56px',
                                height: '56px',
                                borderRadius: '50%',
                                backgroundColor: '#f5b400',
                                fontSize: '26px',
                                lineHeight: '56px',
                                textAlign: 'center',
                              }}
                            >
                              📐
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      <h1
                        style={{
                          color: '#ffffff',
                          fontFamily: 'Arial, sans-serif',
                          fontSize: '22px',
                          fontWeight: 'bold',
                          margin: '0 0 6px 0',
                        }}
                      >
                        {siteConfig.name}
                      </h1>
                      <p
                        style={{
                          color: '#f5b400',
                          fontFamily: 'Arial, sans-serif',
                          fontSize: '14px',
                          margin: 0,
                        }}
                      >
                        Boas-vindas à sua plataforma de estudos!
                      </p>
                    </td>
                  </tr>

                  <tr>
                    <td
                      className="body-content"
                      style={{
                        padding: '32px 28px',
                        fontFamily: 'Arial, sans-serif',
                        color: '#eaeaea',
                      }}
                    >
                      <h2
                        style={{
                          fontSize: '18px',
                          margin: '0 0 14px 0',
                          color: '#ffffff',
                          fontFamily: 'Arial, sans-serif',
                        }}
                      >
                        Olá, {nome}!
                      </h2>

                      <p
                        style={{
                          fontSize: '14px',
                          lineHeight: '1.6',
                          color: '#bbbbbb',
                          margin: '0 0 20px 0',
                          fontFamily: 'Arial, sans-serif',
                        }}
                      >
                        Seja muito bem-vindo(a) à plataforma{' '}
                        <strong style={{ color: '#ffffff' }}>{siteConfig.name}</strong>! Estamos
                        prontos para ajudar você a organizar os estudos em diferentes disciplinas para o ENEM e vestibulares.
                      </p>

                      <div
                        className="feature-box"
                        style={{
                          backgroundColor: '#1f1a08',
                          borderLeft: '3px solid #f5b400',
                          borderRadius: '6px',
                          padding: '16px 18px',
                          marginBottom: '24px',
                        }}
                      >
                        <strong style={{ color: '#ffffff', fontSize: '14px', display: 'block' }}>
                          O que você encontra por aqui:
                        </strong>
                        <ul
                          style={{
                            margin: '10px 0 0 0',
                            paddingLeft: '18px',
                          }}
                        >
                          <li style={{ fontSize: '13.5px', color: '#d8d8d8', marginBottom: '6px', lineHeight: '1.5' }}>
                            <strong style={{ color: '#ffffff' }}>Videoaulas objetivas:</strong> teoria direto ao ponto.
                          </li>
                          <li style={{ fontSize: '13.5px', color: '#d8d8d8', marginBottom: '6px', lineHeight: '1.5' }}>
                            <strong style={{ color: '#ffffff' }}>Exercícios no padrão ENEM:</strong> prática com resoluções comentadas.
                          </li>
                          <li style={{ fontSize: '13.5px', color: '#d8d8d8', marginBottom: '6px', lineHeight: '1.5' }}>
                            <strong style={{ color: '#ffffff' }}>Acompanhamento de Streak:</strong> mantenha sua rotina diária de estudos.
                          </li>
                        </ul>
                      </div>

                      <div className="cta-wrap" style={{ textAlign: 'center', marginBottom: '24px' }}>
                        <a
                          href={baseUrl}
                          className="cta-button"
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#f5b400',
                            color: '#111111',
                            fontFamily: 'Arial, sans-serif',
                            fontWeight: 'bold',
                            fontSize: '14.5px',
                            textDecoration: 'none',
                            padding: '14px 32px',
                            borderRadius: '8px',
                          }}
                        >
                          Acessar Plataforma
                        </a>
                      </div>

                      <div
                        className="tip-box"
                        style={{
                          backgroundColor: '#1f1a08',
                          border: '1px solid #4a3d10',
                          borderRadius: '6px',
                          padding: '14px 16px',
                          fontFamily: 'Arial, sans-serif',
                          fontSize: '13px',
                          color: '#e0c878',
                          lineHeight: '1.4',
                        }}
                      >
                        💡 <strong>Dica:</strong> Salve este e-mail nos seus favoritos para acessar sua área de estudos a qualquer momento.
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div
                className="footer"
                style={{
                  textAlign: 'center',
                  padding: '20px',
                  fontFamily: 'Arial, sans-serif',
                  fontSize: '12px',
                  color: '#777777',
                  lineHeight: '1.5',
                }}
              >
                Se precisar de ajuda, fale com nosso suporte.<br />
                © {currentYear} {siteConfig.name}. Todos os direitos reservados.
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
