import Link from 'next/link';
import { disciplines } from '@/config/site';
import { IconMathSymbols, IconBook2, IconWorld, IconFlask, IconPencil, IconHistory, IconLeaf, IconAtom, IconPlus } from '@tabler/icons-react';

const subjectStyles = {
  matematica: { icon: IconMathSymbols, area: 'math' },
  portugues: { icon: IconBook2, area: 'languages' },
  redacao: { icon: IconPencil, area: 'languages' },
  historia: { icon: IconHistory, area: 'humanities' },
  geografia: { icon: IconWorld, area: 'humanities' },
  biologia: { icon: IconLeaf, area: 'science' },
  fisica: { icon: IconAtom, area: 'science' },
  quimica: { icon: IconFlask, area: 'science' },
};

export default function DisciplineGrid({ grouped = false }: { grouped?: boolean }) {
  if (grouped) {
    const groups = [
      { name: 'Matemática', icon: IconMathSymbols, area: 'math', slugs: ['matematica'] },
      { name: 'Linguagens', icon: IconBook2, area: 'languages', slugs: ['portugues', 'redacao'] },
      { name: 'Humanas', icon: IconWorld, area: 'humanities', slugs: ['historia', 'geografia'] },
      { name: 'Natureza', icon: IconFlask, area: 'science', slugs: ['biologia', 'fisica', 'quimica'] },
    ];
    return <div className="sc-subject-grid sc-subject-groups">{groups.map(group => {
      const Icon = group.icon;
      return <article className="sc-subject" data-area={group.area} key={group.name}>
        <span className="sc-subject-icon" aria-hidden="true"><Icon size={23} stroke={1.5} /></span>
        <h3>{group.name}</h3>
        <div className="sc-group-links">{disciplines.filter(d => group.slugs.includes(d.slug)).map(d => <Link href={`/disciplinas/${d.slug}`} key={d.slug}>{d.name}<span aria-hidden="true">↗</span></Link>)}</div>
      </article>;
    })}</div>;
  }
  return <div className="sc-subject-grid">{disciplines.map((d, i) => {
    const style = subjectStyles[d.slug as keyof typeof subjectStyles] ?? { icon: IconPlus, area: 'other' };
    const Icon = style.icon;
    return <Link className="sc-subject" data-area={style.area} href={`/disciplinas/${d.slug}`} key={d.slug}>
    <div className="sc-subject-top"><span className="sc-subject-icon" aria-hidden="true"><Icon size={24} stroke={1.5} /></span><span className="sc-number">{String(i + 1).padStart(2, '0')}</span></div>
    <h3>{d.name}</h3><p>{d.description}</p><span className="sc-subject-link">Explorar disciplina <span aria-hidden="true">↗</span></span>
  </Link>;
  })}</div>;
}
