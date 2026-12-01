import type { MetadataRoute } from 'next';

const base = process.env.NEXT_PUBLIC_URL || 'http://localhost:3001';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: '*',
      allow: '/',
      // Áreas logadas, administrativas e de pagamento não devem aparecer no Google
      disallow: ['/admin', '/api/', '/dashboard', '/configuracoes', '/checkout', '/area-do-aluno', '/plano', '/cursos/plano', '/exercicios/caderno', '/redefinir-senha', '/esqueci-minha-senha', '/test-login'],
    },
    // Robôs de coleta para IA / raspagem
    { userAgent: ["GPTBot","CCBot","ClaudeBot","anthropic-ai","Google-Extended","Bytespider","PerplexityBot","Amazonbot","Diffbot","omgili"], disallow: "/" },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
