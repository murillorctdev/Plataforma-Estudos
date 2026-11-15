import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getDiscipline, siteConfig } from '@/config/site';
import SiteShell from '@/components/SiteShell';
import DisciplinePage from '@/components/marketing/DisciplinePage';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = getDiscipline((await params).slug);
  return { title: `${d?.name || 'Disciplina'} | ${siteConfig.name}` };
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const d = getDiscipline((await params).slug);
  if (!d) notFound();
  return <SiteShell><DisciplinePage discipline={d} /></SiteShell>;
}
