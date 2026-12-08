'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { IconSearch } from '@tabler/icons-react';
import { Modal } from '@/components/ui/Modal';
import { Kbd } from '@/components/ui/Bits';
import { ICON } from '@/components/ui/icon';

type Resultado = { _id: string; tipo: string; titulo: string; href: string };

const TIPO: Record<string, string> = {
  disciplina: 'Disciplina',
  curso: 'Assunto',
  aula: 'Aula',
  exercicio: 'Questões',
};

/** Campo do topo que abre a busca (clique ou Ctrl K / ⌘ K). */
export function BuscaGlobal() {
  const [aberta, setAberta] = useState(false);

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setAberta(true);
      }
    };
    document.addEventListener('keydown', atalho);
    return () => document.removeEventListener('keydown', atalho);
  }, []);

  return (
    <>
      <button type="button" className="aluno-busca" onClick={() => setAberta(true)} aria-keyshortcuts="Control+K Meta+K">
        <IconSearch {...ICON} />
        <span className="aluno-busca-texto">Buscar aula, questão ou assunto</span>
        <span className="ui-sr-only">Buscar</span>
        <Kbd className="aluno-busca-kbd">Ctrl K</Kbd>
      </button>
      <Modal open={aberta} onClose={() => setAberta(false)} className="aluno-busca-modal">
        {aberta && <Painel onDone={() => setAberta(false)} />}
      </Modal>
    </>
  );
}

function Painel({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const listaId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [itens, setItens] = useState<Resultado[]>([]);
  const [ativo, setAtivo] = useState(-1);
  const [estado, setEstado] = useState<'ocioso' | 'buscando' | 'pronto' | 'erro'>('ocioso');

  useEffect(() => {
    const termo = q.trim();
    setAtivo(-1);
    if (termo.length < 2) {
      setItens([]);
      setEstado('ocioso');
      return;
    }
    setEstado('buscando');
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(termo)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        setItens(Array.isArray(data.results) ? data.results : []);
        setEstado('pronto');
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setEstado('erro');
      }
    }, 250);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const ir = (r: Resultado) => {
    onDone();
    router.push(r.href);
  };

  const status =
    estado === 'buscando'
      ? 'Buscando…'
      : estado === 'erro'
        ? 'A busca não respondeu. Confira a conexão e tente de novo.'
        : estado === 'pronto'
          ? itens.length
            ? `${itens.length} ${itens.length === 1 ? 'resultado' : 'resultados'}`
            : 'Nada encontrado. Tente o nome de uma disciplina ou assunto, como funções ou ecologia.'
          : 'Digite pelo menos 2 letras.';

  return (
    <>
      <Modal.Title className="ui-sr-only">Buscar na plataforma</Modal.Title>
      <div className="aluno-busca-campo">
        <IconSearch {...ICON} />
        <input
          ref={input}
          data-autofocus=""
          type="search"
          role="combobox"
          aria-label="Buscar aula, questão ou assunto"
          aria-expanded={itens.length > 0}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={ativo >= 0 ? `${listaId}-${ativo}` : undefined}
          placeholder="Buscar aula, questão ou assunto…"
          autoComplete="off"
          spellCheck={false}
          maxLength={80}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && itens.length) {
              e.preventDefault();
              setAtivo((i) => (e.key === 'ArrowDown' ? (i + 1) % itens.length : (i <= 0 ? itens.length : i) - 1));
            } else if (e.key === 'Enter') {
              const alvo = itens[ativo >= 0 ? ativo : 0];
              if (alvo) {
                e.preventDefault();
                ir(alvo);
              }
            }
          }}
        />
        <Kbd>Esc</Kbd>
      </div>
      <p className="aluno-busca-status" role="status">
        {status}
      </p>
      <ul id={listaId} role="listbox" aria-label="Resultados" className="aluno-busca-lista">
        {itens.map((r, i) => (
          <li
            key={`${r.tipo}-${r._id}`}
            id={`${listaId}-${i}`}
            role="option"
            aria-selected={i === ativo}
            className="aluno-busca-item"
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setAtivo(i)}
            onClick={() => ir(r)}
          >
            <span className="aluno-busca-titulo">{r.titulo}</span>
            <span className="aluno-busca-tipo">{TIPO[r.tipo] ?? r.tipo}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
