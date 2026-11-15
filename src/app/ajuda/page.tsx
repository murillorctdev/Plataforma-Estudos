import SiteShell from '@/components/SiteShell';
import { siteConfig } from '@/config/site';
import Link from 'next/link';
export default function Ajuda() {
 const contacts = [
 { title: 'E-mail', href: siteConfig.contacts.email ? 'mailto:' + siteConfig.contacts.email : '', text: siteConfig.contacts.email },
 { title: 'WhatsApp', href: siteConfig.contacts.whatsapp ? 'https://wa.me/' + siteConfig.contacts.whatsapp.replace(/\D/g,'') : '', text: 'Fale com nossa equipe' },
 { title: 'Instagram', href: siteConfig.contacts.instagram, text: 'Acompanhe o cursinho' },
 { title: 'YouTube', href: siteConfig.contacts.youtube, text: 'Conheça nosso canal' },
 ].filter(c => c.href);
 return <SiteShell><div className="sc-page"><section className="sc-page-intro"><span className="sc-eyebrow">ESTAMOS AQUI PARA AJUDAR</span><h1>Vamos encontrar<br />seu próximo passo?</h1><p>Orientações para navegar, acessar sua conta e organizar os estudos.</p></section><section className="sc-section sc-section-first"><div className="sc-demo-curriculum">{[
 ['Onde encontro as aulas?', 'Abra Disciplinas, escolha uma matéria e consulte os cursos publicados. Dentro de cada curso você encontra as aulas e os materiais disponibilizados pelo professor.'],
 ['Como acesso minha conta?', 'Use o botão Entrar no menu. Se ainda não tem uma conta, escolha Criar conta na tela de acesso.'],
 ['Como acompanho meu progresso?', 'Na área do aluno, você consulta o andamento das aulas e os resultados das atividades realizadas com sua conta.'],
 ['O que é conteúdo demonstrativo?', 'É uma amostra da organização do cursinho. Os perfis de professores e as trilhas identificadas como demonstrativas serão substituídos pelo conteúdo da equipe responsável.'],
 ].map(([q,a]) => <details key={q}><summary>{q}<b>+</b></summary><div><p>{a}</p></div></details>)}</div></section><section className="sc-section"><h2>Entre em contato</h2>{contacts.length ? <div className="sc-subject-grid">{contacts.map(c => <a className="sc-subject" href={c.href} key={c.title}><h3>{c.title}</h3><p>{c.text}</p></a>)}</div> : <div className="sc-empty"><p>{siteConfig.demo ? 'Espaço demonstrativo para os canais de atendimento do cursinho. Os contatos serão adicionados pela equipe responsável.' : 'Os canais de atendimento serão disponibilizados em breve.'}</p><Link className="sc-text-link" href="/cursos">Voltar às disciplinas →</Link></div>}</section></div></SiteShell>;
}
