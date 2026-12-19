// Componentes da prancheta "Fundamentos" e o roteador por hash.
import { useEffect, useState, type ReactNode } from 'react';
import { NOME_STATUS, type Acao, type Status } from './regras';

// Roteador: '#/jogo/Patchwork' → ['jogo', 'Patchwork']
const ler = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
export function useRota() {
  const [rota, setRota] = useState(ler);
  useEffect(() => {
    const f = () => { setRota(ler()); window.scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return rota;
}
export const link = (...partes: string[]) => '#/' + partes.map(encodeURIComponent).join('/');
export const ir = (...partes: string[]) => { location.hash = link(...partes); };
// Página anterior, para saber se depois de salvar basta voltar
let anterior = '';
let atual = location.hash || '#/';
addEventListener('hashchange', () => { anterior = atual; atual = location.hash || '#/'; });
const mesmo = (a: string, b: string) => decodeURIComponent(a) === decodeURIComponent(b);
/** Sai de um formulário sem deixá-lo no histórico: volta se o destino é a página anterior, senão substitui a atual. */
export function trocar(...partes: string[]) {
  const destino = link(...partes);
  if (anterior && mesmo(destino, anterior)) history.back();
  else location.replace(destino);
}
export const voltar = (...padrao: string[]) => (history.length > 1 ? history.back() : ir(...padrao));

// Ícones (traço, herdam a cor do texto)
const P = {
  rodizio: 'M3 9h10a3 3 0 1 0-3-3M3 15h14a3 3 0 1 1-3 3',
  acervo: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',
  gastos: 'M5 20V10M12 20V4M19 20v-8',
  mais: 'M12 5v14M5 12h14',
  ok: 'M5 12l4 4 10-10',
  relogio: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2',
  alerta: 'M12 4l9 16H3zM12 10v4M12 17v.1',
  voltar: 'M15 5l-7 7 7 7',
  baixo: 'M6 9l6 6 6-6',
  cima: 'M6 15l6-6 6 6',
  fechar: 'M6 6l12 12M18 6L6 18',
  busca: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4',
  abertura: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',
  silica: 'M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z',
  limpeza: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
  compra: 'M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0',
  editar: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  ajustes: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
  estante: 'M3 20h18M5 20V7h3v13M10 20V4h3v16M15.2 8.4l2.9-.8 3 11.6',
  lista: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
};
export type NomeIcone = keyof typeof P;
export function Icone({ n, t = 20, w = 2 }: { n: NomeIcone; t?: number; w?: number }) {
  return (
    <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
  );
}
export const ICONE_ACAO: Record<Acao, NomeIcone> = { abertura: 'abertura', silica: 'silica', limpeza: 'limpeza' };

const SECOES = [
  { id: '', nome: 'Rodízio', icone: 'rodizio' },
  { id: 'acervo', nome: 'Acervo', icone: 'acervo' },
  { id: 'gastos', nome: 'Gastos', icone: 'gastos' },
] as const;

/** Página principal: topo com menu no desktop, navegação embaixo no celular. */
export function Pagina({ secao, children }: { secao: string; children: ReactNode }) {
  return (
    <>
      <header className="topo">
        <a className="marca" href={link()}>
          <img className="marca-icone" src="logo.svg" alt="" />
          <span className="marca-texto">BGM<span className="marca-nome"><span className="marca-sep">·</span>Board Game Manager</span></span>
        </a>
        <nav className="nav-topo" aria-label="Principal">
          {SECOES.map((s) => (
            <a key={s.id} href={link(s.id)} aria-current={secao === s.id ? 'page' : undefined}>{s.nome}</a>
          ))}
        </nav>
        <div className="topo-acoes">
          <a className="btn so-largo" href={link('novo')} style={{ minHeight: 44 }}><Icone n="mais" t={18} w={2.2} />Adicionar jogo</a>
          <a className="btn-icone so-celular" href={link('novo')} aria-label="Adicionar jogo"><Icone n="mais" t={22} w={2.2} /></a>
          <a className="btn-icone" href={link('ajustes')} aria-label="Ajustes"><Icone n="ajustes" t={22} /></a>
        </div>
      </header>
      <main className="conteudo">{children}</main>
      <nav className="nav-baixo" aria-label="Principal">
        {SECOES.map((s) => (
          <a key={s.id} href={link(s.id)} aria-current={secao === s.id ? 'page' : undefined}>
            <Icone n={s.icone} t={22} />{s.nome}
          </a>
        ))}
      </nav>
    </>
  );
}

/** Tela de tarefa: barra com voltar/fechar e rodapé fixo opcional. */
export function Tela({ titulo, fechar, rodape, onVoltar, children }: {
  titulo: string; fechar?: boolean; rodape?: ReactNode; onVoltar: () => void; children: ReactNode;
}) {
  return (
    <>
      <header className="barra-tela">
        <button className="btn-icone" aria-label={fechar ? 'Fechar' : 'Voltar'} onClick={onVoltar}>
          <Icone n={fechar ? 'fechar' : 'voltar'} t={22} w={2.2} />
        </button>
        {titulo ? <h1>{titulo}</h1> : <span style={{ flex: 1 }} />}
        <a className="marca" href={link()} aria-label="Início">
          <img className="marca-icone" src="logo.svg" alt="" />
        </a>
      </header>
      <main className="estreito">{children}</main>
      {rodape && <div className="rodape-fixo"><div>{rodape}</div></div>}
    </>
  );
}

export function Selo({ s }: { s: Status }) {
  const icone: NomeIcone = s === 'emdia' ? 'ok' : s === 'breve' ? 'relogio' : 'alerta';
  return <span className={`status ${s}`}><Icone n={icone} t={14} w={2.5} />{NOME_STATUS[s]}</span>;
}

export function Barra({ s, pct }: { s: Status; pct: number }) {
  return <div className={`barra ${s}`}><div style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} /></div>;
}

/** Linha de ação marcável (toggle). */
export function Marcavel({ ligado, onClick, children, icone, apoio }: {
  ligado: boolean; onClick: () => void; children: ReactNode; icone?: NomeIcone; apoio?: string;
}) {
  return (
    <button type="button" className="acao" aria-pressed={ligado} onClick={onClick} style={icone ? { minHeight: 68 } : undefined}>
      {icone && <span className="acao-icone" style={{ color: 'var(--acento-texto)' }}><Icone n={icone} t={22} /></span>}
      {!icone && <Caixa />}
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <span>{children}</span>
        {apoio && <span className="apoio" style={{ fontWeight: 400 }}>{apoio}</span>}
      </span>
      {icone && <Caixa />}
    </button>
  );
}
// O visto só aparece quando o pai tem aria-pressed=true (via CSS: fundo acento + traço branco)
const Caixa = () => <span className="caixa" style={{ color: '#FFFFFF' }}><Icone n="ok" t={16} w={3} /></span>;

export function Interruptor({ ligado, onClick, rotulo }: { ligado: boolean; onClick: () => void; rotulo: string }) {
  return (
    <button type="button" role="switch" className="interruptor" aria-checked={ligado} aria-label={rotulo} onClick={onClick}>
      <span><span /></span>
    </button>
  );
}

/** Grupo de botões de escolha única (controle segmentado). */
export function Segmentado<T extends string>({ rotulo, valor, opcoes, onChange }: {
  rotulo: string; valor: T; opcoes: [T, string][]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="group" aria-label={rotulo}>
      {opcoes.map(([v, nome]) => (
        <button key={v} type="button" aria-pressed={valor === v} onClick={() => onChange(v)}>{nome}</button>
      ))}
    </div>
  );
}
