'use client';
import Link from 'next/link';
import type { Page } from '@/types';
import { siteConfig } from '@/config/site';
import { LogoSimbolo } from './Logo';
export default function Footer(_props: { onNavigate: (p: Page) => void }) {
 return <footer className="sc-footer"><div className="sc-footer-top"><div><Link href="/" className="sc-brand"><LogoSimbolo /><strong>{siteConfig.name}</strong></Link><p>{siteConfig.tagline}</p></div><nav aria-label="Links do rodapé"><Link href="/cursos">Disciplinas</Link><Link href="/sobre">Professores</Link><Link href="/dashboard">Área do aluno</Link><Link href="/ajuda">Ajuda e contato</Link></nav></div><div className="sc-footer-bottom"><span>© {new Date().getFullYear()} {siteConfig.name}.</span><span>{siteConfig.demo ? 'Demonstração comercial · conteúdo personalizável' : 'Conhecimento para ir além.'}</span></div></footer>;
}
