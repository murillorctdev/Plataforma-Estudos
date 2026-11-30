/**
 * Estados de carregamento (padrão Lumora):
 * - Layout conhecido (listas, cartões, painéis): <Skeleton />, que mostra onde cada coisa vai ficar.
 * - Resultado incerto (pagamento, envio, tela que pode virar coisas diferentes): <Spinner label="…" />.
 * - Os dois só aparecem depois de ~0,4 s, para não piscar em respostas rápidas.
 */
type SkeletonVariant = 'cards' | 'rows' | 'question' | 'panel' | 'player' | 'stats';

const Bar = ({ w, h }: { w?: string; h?: number }) => (
  <span className="sk-bar" style={{ width: w, height: h }} />
);

function Card() {
  return <div className="sk-card"><span className="sk-block" /><Bar w="70%" h={14} /><Bar w="45%" /></div>;
}

function Row() {
  return <div className="sk-row"><span className="sk-square" /><span className="sk-row-text"><Bar w="55%" h={13} /><Bar w="35%" /></span><Bar w="64px" /></div>;
}

export function Skeleton({ variant = 'rows', count, label = 'Carregando' }: { variant?: SkeletonVariant; count?: number; label?: string }) {
  let body: React.ReactNode;
  if (variant === 'cards') {
    body = <div className="sk-grid">{Array.from({ length: count ?? 6 }, (_, i) => <Card key={i} />)}</div>;
  } else if (variant === 'question') {
    body = <div className="sk-panel"><Bar w="30%" /><Bar w="90%" h={18} /><Bar w="75%" h={18} />
      <div className="sk-stack">{Array.from({ length: count ?? 5 }, (_, i) => <div className="sk-option" key={i}><span className="sk-square sm" /><Bar w={`${60 - i * 6}%`} /></div>)}</div></div>;
  } else if (variant === 'panel') {
    body = <div className="sk-panel"><Bar w="40%" h={16} />{Array.from({ length: count ?? 3 }, (_, i) => <Bar key={i} w={`${92 - i * 14}%`} />)}</div>;
  } else if (variant === 'player') {
    body = <div className="sk-player"><div><span className="sk-block video" /><Bar w="50%" h={18} /><Bar w="80%" /></div><div className="sk-stack">{Array.from({ length: count ?? 6 }, (_, i) => <Row key={i} />)}</div></div>;
  } else if (variant === 'stats') {
    body = <><div className="sk-tiles">{Array.from({ length: count ?? 4 }, (_, i) => <div className="sk-panel tile" key={i}><Bar w="50%" /><Bar w="35%" h={22} /></div>)}</div><div className="sk-panel"><span className="sk-block chart" /></div></>;
  } else {
    body = <div className="sk-stack">{Array.from({ length: count ?? 4 }, (_, i) => <Row key={i} />)}</div>;
  }
  return <div className="sk" role="status" aria-busy="true"><span className="sr-only">{label}…</span><div aria-hidden="true">{body}</div></div>;
}

export function Spinner({ label, block = false }: { label: string; block?: boolean }) {
  return <div className={`sk-spinner${block ? ' block' : ''}`} role="status"><span className="sk-ring" aria-hidden="true" /><span>{label}</span></div>;
}
