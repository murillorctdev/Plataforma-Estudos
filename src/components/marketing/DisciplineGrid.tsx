import Link from 'next/link';
import { disciplines } from '@/config/site';
import { IconMathSymbols, IconBook2, IconWorld, IconFlask } from '@tabler/icons-react';

export default function DisciplineGrid({ grouped = false }: { grouped?: boolean }) {
  if (grouped) {
    const groups = [
      { name: 'Matemática', icon: IconMathSymbols, slugs: ['matematica'] },
      { name: 'Linguagens', icon: IconBook2, slugs: ['portugues', 'redacao'] },
      { name: 'Humanas', icon: IconWorld, slugs: ['historia', 'geografia'] },
      { name: 'Natureza', icon: IconFlask, slugs: ['biologia', 'fisica', 'quimica'] },
    ];
    return <div className="sc-subject-grid sc-subject-groups">{groups.map(group => {
      const Icon = group.icon;
      return <article className="sc-subject" key={group.name}>
        <span className="sc-subject-icon" aria-hidden="true"><Icon size={23} stroke={1.5} /></span>
        <h3>{group.name}</h3>
        <div className="sc-group-links">{disciplines.filter(d => group.slugs.includes(d.slug)).map(d => <Link href={`/disciplinas/${d.slug}`} key={d.slug}>{d.name}<span aria-hidden="true">↗</span></Link>)}</div>
      </article>;
    })}</div>;
  }
  return <div className="sc-subject-grid">{disciplines.map((d, i) => <Link className="sc-subject" href={`/disciplinas/${d.slug}`} key={d.slug}>
    <div className="sc-subject-top"><span className="sc-subject-icon" aria-hidden="true">{d.symbol}</span><span className="sc-number">{String(i + 1).padStart(2, '0')}</span></div>
    <h3>{d.name}</h3><p>{d.description}</p><span className="sc-subject-link">Explorar disciplina <span aria-hidden="true">↗</span></span>
  </Link>)}</div>;
}
