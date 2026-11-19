'use client';

import { useState } from 'react';
import { IconArrowRight, IconBook2, IconChevronUp } from '@tabler/icons-react';

export default function StudentPreview() {
  const [expanded, setExpanded] = useState(false);

  return <article className="sc-demo-lesson" aria-labelledby="demo-lesson-title">
    <div className="sc-demo-cover">
      <span className="sc-lesson-label"><IconBook2 size={16} aria-hidden="true" /> Aula demonstrativa · Matemática</span>
      <div className="sc-lesson-board">
        <span className="sc-cover-caption">Porcentagem no dia a dia</span>
        <div className="sc-lesson-equation"><span>R$ 150</span><span className="sc-discount">−20%</span><IconArrowRight size={24} aria-hidden="true" /><strong>R$ 120</strong></div>
        <div className="sc-percentage-bar" aria-hidden="true"><span /><span /><span /><span /><span /></div>
        <span className="sc-board-note">20% de desconto. Um conceito, muitas aplicações.</span>
      </div>
    </div>
    <div className="sc-demo-lesson-body">
      <h2 id="demo-lesson-title">Porcentagem na prática</h2>
      <button type="button" className="sc-button" aria-expanded={expanded} aria-controls="demo-lesson-example" onClick={() => setExpanded(!expanded)}>
        {expanded ? <IconChevronUp size={18} aria-hidden="true" /> : <IconBook2 size={18} aria-hidden="true" />}
        {expanded ? 'Recolher exemplo' : 'Experimentar uma aula'}
      </button>
      <div id="demo-lesson-example" className="sc-lesson-example" hidden={!expanded}>
        <p>Um produto custa <strong>R$ 150</strong> e está com <strong>20% de desconto</strong>.</p>
        <dl>
          <div><dt>Valor do desconto</dt><dd>150 × 0,20 = <strong>R$ 30</strong></dd></div>
          <div><dt>Preço final</dt><dd>150 − 30 = <strong>R$ 120</strong></dd></div>
        </dl>
      </div>
    </div>
  </article>;
}
