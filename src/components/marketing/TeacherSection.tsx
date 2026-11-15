import { siteConfig } from '@/config/site';
import { IconUser, IconSchool } from '@tabler/icons-react';

export default function TeacherSection() {
  return <section className="sc-section" id="professores" aria-labelledby="teacher-title">
    <div className="sc-section-heading"><div><span className="sc-eyebrow">GENTE QUE ENSINA, GENTE QUE INSPIRA</span><h2 id="teacher-title">Conheça seus professores</h2></div><p>Uma pessoa ou uma equipe inteira.<br />Diferentes saberes, o mesmo cuidado com você.</p></div>
    {siteConfig.demo && <p className="sc-demo-note">Perfis demonstrativos · nomes, fotos e currículos serão personalizados pelo cursinho.</p>}
    <div className="sc-teachers">{siteConfig.teachers.map(t => <article className="sc-teacher" key={t.id}>
      <div className="sc-teacher-photo">{t.photo ? <img src={t.photo} alt={`Foto de ${t.name}`} /> : <><IconUser size={62} stroke={1} aria-hidden="true" /><span>Espaço para foto</span></>}<span className="sc-teacher-discipline">{t.discipline}</span></div>
      <div className="sc-teacher-info"><h3>{t.name}</h3><p className="sc-education"><IconSchool size={17} aria-hidden="true" />{t.education}</p><p>{t.experience}</p></div>
    </article>)}</div>
  </section>;
}
