import { useState, useRef, useEffect, useId } from 'react';
import { useRouter } from 'next/navigation';
import { IconSearch, IconX } from '@tabler/icons-react';

interface Result { _id: string; tipo: string; titulo: string; href: string; }

export default function SearchInput(_props: { onNavigate: any; onSelectConteudo: any }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(-1);
  const [attempt, setAttempt] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const close = (restoreFocus = false) => {
    setIsExpanded(false); setQuery(''); setResults([]); setActive(-1);
    if (restoreFocus) requestAnimationFrame(() => toggleRef.current?.focus());
  };

  useEffect(() => {
    const outside = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setIsExpanded(false);
    };
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, []);

  useEffect(() => { if (isExpanded) inputRef.current?.focus(); }, [isExpanded]);

  useEffect(() => {
    setResults([]); setError(''); setActive(-1);
    if (!isExpanded || query.trim().length < 2) { setLoading(false); return; }
    const controller = new AbortController();
    let current = true;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (current) setResults(Array.isArray(data.results) ? data.results : []);
      } catch {
        if (current) setError('Não foi possível buscar. Verifique sua conexão e tente novamente.');
      } finally { if (current) setLoading(false); }
    }, 350);
    return () => { current = false; clearTimeout(timer); controller.abort(); };
  }, [query, isExpanded, attempt]);

  const select = (item: Result) => { close(); router.push(item.href); };
  const showResults = isExpanded && query.trim().length >= 2;
  return (
    <div className={`search-wrapper ${isExpanded ? 'expanded' : ''}`} ref={wrapperRef} onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); close(true); }
    }}>
      {!isExpanded && <button ref={toggleRef} type="button" className="search-toggle-btn" onClick={() => setIsExpanded(true)} aria-label="Buscar" title="Buscar aulas e exercícios"><IconSearch size={18} /></button>}
      {isExpanded && <div className="search-input-container">
        <IconSearch size={18} className="search-icon" />
        <input ref={inputRef} type="text" role="combobox" aria-label="Buscar aulas e exercícios" aria-autocomplete="list"
          aria-expanded={showResults} aria-controls={showResults ? listId : undefined}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          placeholder="Buscar aulas, exercícios..." maxLength={80} value={query}
          onChange={(e) => { setQuery(e.target.value); setResults([]); setActive(-1); }}
          onKeyDown={(event) => {
            if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && results.length) {
              event.preventDefault();
              setActive((index) => event.key === 'ArrowDown' ? (index + 1) % results.length : (index <= 0 ? results.length : index) - 1);
            } else if (event.key === 'Enter' && active >= 0 && results[active]) {
              event.preventDefault(); select(results[active]);
            }
          }} />
        {loading && <div className="search-spinner" aria-hidden="true" />}
        <button type="button" className="search-close-btn" onClick={() => close(true)} aria-label="Fechar busca"><IconX size={17} /></button>
      </div>}
      {showResults && <div className="search-dropdown glass-panel">
        <div role="status" className="search-status">
          {loading ? 'Buscando...' : error || (results.length ? `${results.length} resultados encontrados.` : 'Nenhum resultado encontrado. Tente uma disciplina ou assunto, como Português, Biologia ou funções.')}
        </div>
        {error && <button type="button" className="search-retry" onClick={() => setAttempt((n) => n + 1)}>Tentar novamente</button>}
        <div id={listId} role="listbox" aria-label="Resultados da busca">
          {results.map((item, index) => <div key={`${item.tipo}-${item._id}`} id={`${listId}-${index}`}
            role="option" aria-selected={active === index} className={`search-item${active === index ? ' active' : ''}`}
            onMouseDown={(e) => e.preventDefault()} onClick={() => select(item)}>
            <span className="search-item-type">{item.tipo}</span><span className="search-item-title">{item.titulo}</span>
          </div>)}
        </div>
      </div>}
    </div>
  );
}
