'use client';
import Link from 'next/link';
import type { Page } from '@/types';
import { siteConfig } from '@/config/site';
import TeacherSection from '@/components/marketing/TeacherSection';
import { ButtonLink } from '@/components/ui';
export default function AboutPage(_props: { onNavigate: (p: Page) => void }) {
 return <div className="sc-page"><section className="sc-page-intro"><span className="sc-eyebrow">ENSINAR É ABRIR POSSIBILIDADES</span><h1>Diferentes saberes.<br />Um objetivo em comum.</h1><p>No {siteConfig.name}, cada disciplina tem seu espaço. Nossa proposta é reunir conteúdos, prática e acompanhamento em uma experiência de estudo organizada e acessível.</p></section><TeacherSection /><section className="sc-journey"><div><span className="sc-eyebrow">APRENDER COM PROPÓSITO</span><h2>Você no centro<br />da preparação.</h2></div><div><p>Aulas para construir conhecimento. Materiais para revisar. Exercícios para colocar o aprendizado em prática. Um espaço para acompanhar seu caminho.</p>{siteConfig.demo && <p className="sc-demo-note">Esta é uma demonstração comercial personalizável. Os perfis acima são espaços reservados, sem atribuição de formação, experiência ou resultados a pessoas reais.</p>}<ButtonLink variant="primary" href="/cursos">Conheça as disciplinas →</ButtonLink></div></section></div>;
}
