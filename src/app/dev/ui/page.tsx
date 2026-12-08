import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Galeria } from './Galeria';

export const metadata: Metadata = {
  title: 'Componentes · desenvolvimento',
  robots: { index: false, follow: false },
};

// Só existe em `next dev`. Em produção responde 404.
export default function DevUiPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <Galeria />;
}
