/** @type {import('next').NextConfig} */
// Em desenvolvimento o servidor só responde HTTP; forçar HTTPS quebra o acesso pelo IP da rede (celular).
const isProd = process.env.NODE_ENV === "production";

const ContentSecurityPolicy = `
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://apis.google.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com data:;
  img-src 'self' data: blob: https:;
  media-src 'self' https: data: blob:;
  connect-src 'self' https://accounts.google.com https://api.asaas.com https://*.resend.com https://*.sentry.io;
  frame-src 'self' https://accounts.google.com https://www.youtube.com https://player.vimeo.com https://*.asaas.com;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  ${isProd ? "upgrade-insecure-requests;" : ""}
`.replace(/\s{2,}/g, ' ').trim();

const nextConfig = {
  // Produção: sem source maps no navegador e sem cabeçalho "X-Powered-By".
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  // Permite abrir o servidor de desenvolvimento pelo IP da rede local (ex.: celular no mesmo Wi-Fi).
  // Defina DEV_ORIGINS no .env.local (ex.: DEV_ORIGINS=192.168.0.10), separando vários por vírgula.
  allowedDevOrigins: (process.env.DEV_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Security Headers
          { key: "Content-Security-Policy", value: ContentSecurityPolicy },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
    ];
  },
  async rewrites() {
    return [];
  },
};

module.exports = nextConfig;

