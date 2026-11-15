import type { MetadataRoute } from 'next';
import { disciplines } from '@/config/site';

const base = process.env.NEXT_PUBLIC_URL || 'http://localhost:3001';

/** Só as páginas públicas (as áreas do aluno exigem login e ficam de fora). */
export default function sitemap(): MetadataRoute.Sitemap {
  const agora = new Date();
  return [
    ...disciplines.map(d => ({ url: `${base}/disciplinas/${d.slug}`, lastModified: agora, changeFrequency: 'weekly' as const, priority: 0.8 })),
    { url: `${base}/`, lastModified: agora, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/planos`, lastModified: agora, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/cursos`, lastModified: agora, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/sobre`, lastModified: agora, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/ajuda`, lastModified: agora, changeFrequency: 'monthly', priority: 0.4 },
  ];
}
