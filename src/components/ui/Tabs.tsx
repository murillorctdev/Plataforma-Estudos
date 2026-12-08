'use client';

import { createContext, useContext, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './icon';

interface TabsContextValue {
  state: { value: string };
  actions: { select: (value: string) => void };
  meta: { baseId: string };
}

const TabsContext = createContext<TabsContextValue | null>(null);
function useTabs() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('Tabs.* precisa estar dentro de <Tabs>');
  return ctx;
}
const idOf = (base: string, value: string, kind: 'tab' | 'panel') => `${base}-${kind}-${value.replace(/\s+/g, '-')}`;

type TabsProps = {
  /** Controlado: passe value + onValueChange. Não controlado: defaultValue. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
  className?: string;
};

function TabsRoot({ value, defaultValue = '', onValueChange, children, className }: TabsProps) {
  const [inner, setInner] = useState(defaultValue);
  const baseId = useId();
  const current = value ?? inner;
  const select = (v: string) => {
    if (value === undefined) setInner(v);
    onValueChange?.(v);
  };
  return (
    <TabsContext.Provider value={{ state: { value: current }, actions: { select }, meta: { baseId } }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

/** Setas esquerda/direita, Home e End movem entre as abas (padrão WAI-ARIA). */
function TabsList({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const tabs = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)') ?? []);
    const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const next =
      e.key === 'ArrowRight' ? tabs[(i + 1) % tabs.length]
      : e.key === 'ArrowLeft' ? tabs[(i - 1 + tabs.length) % tabs.length]
      : e.key === 'Home' ? tabs[0]
      : e.key === 'End' ? tabs[tabs.length - 1]
      : null;
    if (next) {
      e.preventDefault();
      next.focus();
      next.click();
    }
  };
  return (
    <div ref={ref} role="tablist" aria-label={label} className={cx('ui-tabs-list', className)} onKeyDown={onKeyDown}>
      {children}
    </div>
  );
}

function Tab({ value, children, disabled }: { value: string; children: ReactNode; disabled?: boolean }) {
  const { state, actions, meta } = useTabs();
  const selected = state.value === value;
  return (
    <button
      type="button"
      role="tab"
      id={idOf(meta.baseId, value, 'tab')}
      aria-selected={selected}
      aria-controls={idOf(meta.baseId, value, 'panel')}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      className="ui-tab"
      onClick={() => actions.select(value)}
    >
      {children}
    </button>
  );
}

function TabsPanel({ value, children, className }: { value: string; children: ReactNode; className?: string }) {
  const { state, meta } = useTabs();
  if (state.value !== value) return null;
  return (
    <div
      role="tabpanel"
      id={idOf(meta.baseId, value, 'panel')}
      aria-labelledby={idOf(meta.baseId, value, 'tab')}
      tabIndex={0}
      className={cx('ui-tab-panel', className)}
    >
      {children}
    </div>
  );
}

export const Tabs = Object.assign(TabsRoot, { List: TabsList, Tab, Panel: TabsPanel });
