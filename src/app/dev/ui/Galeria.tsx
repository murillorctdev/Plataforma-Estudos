'use client';

import { useState, type ReactNode } from 'react';
import { IconArrowRight, IconCheck, IconClock, IconNotebook, IconPlayerPlay, IconTarget, IconTrash } from '@tabler/icons-react';
import {
  Button, ButtonLink, IconButton, Card, CardLink, Chip, ChipLabel, AreaDot, Tag, ProgressBar, ProgressRing,
  Checklist, CheckItem, OptionGroup, OptionRow, StreakPill, XPPill, Sticker, Callout, Kbd, Skeleton, EmptyState,
  Tabs, Modal, ToastProvider, useToast, Table, ICON, type Area, type OptionState,
} from '@/components/ui';
import { THEMES, THEME_LABELS, type ThemeName } from '@/lib/theme';
import './galeria.css';

export function Galeria() {
  return (
    <main className="gal">
      <header className="gal-top">
        <h1>Componentes</h1>
        <p>Os mesmos componentes nos quatro temas. Só em desenvolvimento.</p>
        <nav aria-label="Temas">
          {THEMES.map((t) => (
            <a key={t} href={`#tema-${t}`}>
              {THEME_LABELS[t]}
            </a>
          ))}
        </nav>
      </header>
      {THEMES.map((t) => (
        <ToastProvider key={t}>
          <TemaSecao tema={t} />
        </ToastProvider>
      ))}
    </main>
  );
}

function Bloco({ titulo, children, largo }: { titulo: string; children: ReactNode; largo?: boolean }) {
  return (
    <div role="group" className="gal-bloco" data-largo={largo || undefined} aria-label={titulo}>
      <h3 className="gal-bloco-titulo">{titulo}</h3>
      {children}
    </div>
  );
}

const AREAS: Array<[Area, string]> = [
  ['matematica', 'Matemática'],
  ['linguagens', 'Linguagens'],
  ['redacao', 'Redação'],
  ['humanas', 'Humanas'],
  ['natureza', 'Natureza'],
];

function TemaSecao({ tema }: { tema: ThemeName }) {
  const { show } = useToast();
  const [areas, setAreas] = useState<Area[]>(['matematica']);
  const [feito, setFeito] = useState([true, false, false]);
  const [modal, setModal] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [escolha, setEscolha] = useState<string | null>('B');

  const estado = (l: string): OptionState => (l === escolha ? 'selected' : l === 'E' ? 'struck' : 'idle');

  return (
    <div className="ui-theme-scope gal-tema" data-theme={tema} id={`tema-${tema}`}>
      <h2 className="gal-tema-titulo">{THEME_LABELS[tema]}</h2>

      <div className="gal-grade">
        <Bloco titulo="Button" largo>
          <div className="gal-linha">
            <Button variant="primary">Continuar</Button>
            <Button>Secundário</Button>
            <Button variant="ghost">Fantasma</Button>
            <Button variant="danger">
              <IconTrash {...ICON} />
              Excluir conta
            </Button>
          </div>
          <div className="gal-linha">
            <Button variant="primary" size="sm">Pequeno</Button>
            <Button variant="primary" size="md">Médio</Button>
            <Button variant="primary" size="lg">
              Grande <IconArrowRight {...ICON} />
            </Button>
            <Button
              variant="primary"
              loading={carregando}
              onClick={() => {
                setCarregando(true);
                setTimeout(() => setCarregando(false), 1500);
              }}
            >
              Salvar
            </Button>
            <Button disabled>Indisponível</Button>
            <ButtonLink href="#tema-caderno" variant="secondary">Link com cara de botão</ButtonLink>
            <IconButton aria-label="Assistir aula" icon={<IconPlayerPlay {...ICON} />} />
          </div>
        </Bloco>

        <Bloco titulo="Card">
          <Card>
            <Card.Header>
              <Card.Title>Revisão do dia</Card.Title>
              <Tag tone="warning">Vence hoje</Tag>
            </Card.Header>
            <Card.Body>
              <span className="num gal-grande">8</span>
              <span className="gal-suave">questões que você errou há 3 e 7 dias.</span>
            </Card.Body>
            <Card.Footer>
              <Button variant="primary" width="full">Revisar agora</Button>
            </Card.Footer>
          </Card>
        </Bloco>

        <Bloco titulo="Card flat e CardLink">
          <Card variant="flat" padding="tight">
            <Card.Body>Grupo dentro de outro cartão, sem sombra.</Card.Body>
          </Card>
          <CardLink href="#tema-caderno" padding="tight">
            <Card.Header>
              <span className="gal-linha gal-linha-justa">
                <AreaDot area="natureza" />
                <b>Biologia</b>
              </span>
              <IconArrowRight {...ICON} />
            </Card.Header>
            <span className="num gal-suave">118 aulas · 990 questões</span>
          </CardLink>
        </Bloco>

        <Bloco titulo="Chip e Tag">
          <div className="gal-linha">
            {AREAS.map(([a, n]) => (
              <Chip
                key={a}
                area={a}
                pressed={areas.includes(a)}
                onPressedChange={(on) => setAreas((l) => (on ? [...l, a] : l.filter((x) => x !== a)))}
              >
                {n}
              </Chip>
            ))}
          </div>
          <ChipLabel area="natureza">
            ENEM 2027 · faltam <span className="num">326</span> dias
          </ChipLabel>
          <div className="gal-linha">
            <Tag>Plano grátis</Tag>
            <Tag tone="ok">2 grátis</Tag>
            <Tag tone="error">Atrasada</Tag>
            <Tag tone="warning">Vence hoje</Tag>
          </div>
        </Bloco>

        <Bloco titulo="ProgressBar e ProgressRing">
          <ProgressBar value={4} max={9} label="Progresso do módulo">
            <span>Progresso</span>
            <span className="num">4 de 9</span>
          </ProgressBar>
          <ProgressBar value={78} label="XP até o próximo adesivo" tone="marker">
            <span>Próximo adesivo</span>
            <span className="num">140 XP</span>
          </ProgressBar>
          <div className="gal-linha">
            <ProgressRing value={41} max={60} label="Meta do dia: 41 de 60 minutos" number={41} caption="de 60 min" />
            <ProgressRing value={68} label="Meta do dia" size="sm" number={41} />
          </div>
        </Bloco>

        <Bloco titulo="Checklist">
          <Checklist>
            {[
              ['Função quadrática: vértice e raízes', 'matematica', 'Aula · 14 min', '+20 XP'],
              ['10 questões de Ecologia, ENEM 2019 a 2024, com uma descrição longa para ver a quebra de linha', 'natureza', 'Questões', '+50 XP'],
              ['Revisão do dia', undefined, '8 questões vencem hoje', '+30 XP'],
            ].map(([titulo, area, det, xp], i) => (
              <CheckItem key={i} checked={feito[i]} onCheckedChange={(c) => setFeito((f) => f.map((v, j) => (j === i ? c : v)))}>
                <CheckItem.Content>
                  <CheckItem.Title>{titulo}</CheckItem.Title>
                  <CheckItem.Detail>
                    {area && <AreaDot area={area as Area} />}
                    {det}
                  </CheckItem.Detail>
                </CheckItem.Content>
                <CheckItem.Aside>{xp}</CheckItem.Aside>
              </CheckItem>
            ))}
          </Checklist>
        </Bloco>

        <Bloco titulo="OptionRow (escolha)">
          <OptionGroup label="Alternativas da questão 137">
            {['3 000', '4 500', '6 000', '9 000', '18 000'].map((t, i) => {
              const l = 'ABCDE'[i];
              return (
                <OptionRow key={l} letter={l} state={estado(l)} onSelect={() => setEscolha(l)}>
                  <span className="num">{t}</span> litros
                </OptionRow>
              );
            })}
          </OptionGroup>
        </Bloco>

        <Bloco titulo="OptionRow (correção)">
          <OptionGroup label="Correção da questão">
            <OptionRow letter="A" state="struck">competiu com as algas por nutrientes</OptionRow>
            <OptionRow letter="B" state="right">reduziu a população de consumidores primários das algas</OptionRow>
            <OptionRow letter="C" state="wrong">aumentou a quantidade de luz no lago</OptionRow>
            <OptionRow letter="D">eliminou os decompositores do ambiente</OptionRow>
          </OptionGroup>
        </Bloco>

        <Bloco titulo="Pills e Sticker">
          <div className="gal-linha">
            <StreakPill days={12} />
            <XPPill xp={2340} />
          </div>
          <div className="gal-linha">
            <Sticker icon={<IconTarget {...ICON} />}>10 acertos seguidos</Sticker>
            <Sticker icon={<IconClock {...ICON} />}>1º simulado</Sticker>
            <Sticker icon={<IconCheck {...ICON} />} state="locked">Vestibulando</Sticker>
          </div>
        </Bloco>

        <Bloco titulo="Callout e Kbd">
          <Callout source="Equipe Seu Cursinho">“A gente não quer que você estude mais. Quer que você estude o que falta.”</Callout>
          <p className="gal-suave">
            Use <Kbd>A</Kbd> a <Kbd>E</Kbd> para escolher e <Kbd>Ctrl K</Kbd> para buscar.
          </p>
        </Bloco>

        <Bloco titulo="Tabs">
          <Tabs defaultValue="anotacoes">
            <Tabs.List label="Conteúdo da aula">
              <Tabs.Tab value="resumo">Resumo</Tabs.Tab>
              <Tabs.Tab value="anotacoes">Anotações</Tabs.Tab>
              <Tabs.Tab value="questoes">
                Questões <span className="num">3</span>
              </Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="resumo">A parábola tem o vértice em x = −b/2a.</Tabs.Panel>
            <Tabs.Panel value="anotacoes">
              <div className="pauta gal-pauta">
                <Tag className="num">04:12</Tag> Vértice: x = −b/2a. Se Δ &lt; 0, <span className="marca-texto">não há raiz real</span>.
              </div>
            </Tabs.Panel>
            <Tabs.Panel value="questoes">Três questões rápidas sobre vértice e raízes.</Tabs.Panel>
          </Tabs>
        </Bloco>

        <Bloco titulo="Modal e Toast">
          <div className="gal-linha">
            <Button variant="primary" onClick={() => setModal(true)}>Abrir modal</Button>
            <Button onClick={() => show('Anotação salva', 'ok')}>Mostrar aviso</Button>
            <Button variant="ghost" onClick={() => show('Não deu para salvar. Confira a conexão e tente de novo.', 'error')}>
              Aviso de erro
            </Button>
          </div>
          <Modal open={modal} onClose={() => setModal(false)}>
            <Modal.Header>
              <Tag>Plano grátis</Tag>
              <Modal.Close />
            </Modal.Header>
            <Modal.Title>Você fez as 20 questões de hoje</Modal.Title>
            <Modal.Description>Amanhã libera mais 20. No Completo não tem limite.</Modal.Description>
            <Modal.Footer>
              <Button variant="primary" size="lg" width="full" data-autofocus="">
                Ver o Completo
              </Button>
              <Button variant="ghost" width="full" onClick={() => setModal(false)}>
                Volto amanhã
              </Button>
            </Modal.Footer>
          </Modal>
        </Bloco>

        <Bloco titulo="Skeleton e EmptyState">
          <div className="gal-esqueleto" aria-busy="true" aria-label="Carregando">
            <Skeleton width="60%" />
            <Skeleton width="90%" />
            <Skeleton width="40%" />
            <Skeleton width={80} height={80} shape="circle" />
          </div>
          <EmptyState>
            <EmptyState.Icon>
              <IconNotebook {...ICON} />
            </EmptyState.Icon>
            <EmptyState.Title>Seu caderno de erros está vazio</EmptyState.Title>
            <EmptyState.Description>Quando errar uma questão, ela aparece aqui para você revisar no dia certo.</EmptyState.Description>
            <EmptyState.Action>
              <Button variant="primary">Fazer 10 questões</Button>
            </EmptyState.Action>
          </EmptyState>
        </Bloco>

        <Bloco titulo="Table" largo>
          <Table caption="Alunos recentes">
            <Table.Head>
              <Table.HeaderCell>Aluno</Table.HeaderCell>
              <Table.HeaderCell>Plano</Table.HeaderCell>
              <Table.HeaderCell align="end">Questões</Table.HeaderCell>
              <Table.HeaderCell align="end">Último acesso</Table.HeaderCell>
            </Table.Head>
            <Table.Body>
              {[
                ['Ana Souza', 'Completo', 1240, '08/12/2026'],
                ['Bruno Lima', 'Grátis', 312, '07/12/2026'],
                ['Carla Dias', 'Completo', 2875, '05/12/2026'],
              ].map(([n, p, q, d], i) => (
                <Table.Row key={n as string} selected={i === 1}>
                  <Table.Cell>{n}</Table.Cell>
                  <Table.Cell>
                    <Tag tone={p === 'Completo' ? 'ok' : 'neutral'}>{p}</Tag>
                  </Table.Cell>
                  <Table.Cell align="end" numeric>
                    {new Intl.NumberFormat('pt-BR').format(q as number)}
                  </Table.Cell>
                  <Table.Cell align="end" numeric>
                    {d}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </Bloco>
      </div>
    </div>
  );
}
