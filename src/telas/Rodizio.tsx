// 1A Fila de rodízio + 1B Estante, na mesma página.
import { Fragment, useMemo, useState } from 'react';
import { URL_GUIA, useDados } from '../dados';
import { ACOES, NOME_ACAO, NOME_STATUS, diaMes, faixa, hoje, quando, recentes, rodizio, ultimoCuidado, type Cuidado, type ItemRodizio } from '../regras';
import { ICONE_ACAO, Icone, Pagina, Segmentado, link } from '../ui';

// Seleção da fila: fica guardada enquanto o app está aberto, para voltar da tela de registro sem perdê-la.
let selecaoGuardada = new Set<string>();
export const limparSelecao = () => { selecaoGuardada = new Set(); };

type Filtro = 'cuidado' | 'recentes' | 'todos';

export default function Rodizio() {
  const { jogos, cuidados, intervalo, exemplo } = useDados();
  const h = hoje();
  const itens = rodizio(jogos, cuidados, intervalo, h);
  const rec = recentes(cuidados, h);
  const doRecente = [...rec.keys()].flatMap((n) => itens.filter((i) => i.jogo.nome === n));
  const [vista, setVista] = useState<'lista' | 'estante'>('lista');
  const [filtro, setFiltro] = useState<Filtro>('cuidado');
  const precisam = itens.filter((i) => i.status !== 'emdia' || i.novo);
  const vencidos = itens.filter((i) => i.status === 'vencido').length;
  const breves = itens.filter((i) => i.status === 'breve').length;
  const novos = itens.filter((i) => i.novo).length;

  return (
    <Pagina secao="">
      <div className="pilha rodizio" style={{ gap: 16 }}>
        {exemplo && (
          <p className="cartao apoio" style={{ padding: '12px 16px' }}>
            Mostrando dados de exemplo. <a href={link('conectar')}>Conectar a planilha</a> · <a href={URL_GUIA} target="_blank" rel="noopener noreferrer">Como instalar</a>
          </p>
        )}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <h1>Rodízio</h1>
            <p className="sub">{itens.length} jogos · {vencidos} {vencidos === 1 ? 'vencido' : 'vencidos'} · {breves} em breve{novos > 0 && ` · ${novos} ${novos === 1 ? 'novo' : 'novos'}`}</p>
          </div>
          <button className="btn-icone" aria-label={vista === 'lista' ? 'Ver como estante' : 'Ver como lista'}
            onClick={() => setVista(vista === 'lista' ? 'estante' : 'lista')}>
            <Icone n={vista === 'lista' ? 'estante' : 'lista'} t={20} />
          </button>
        </div>

        <div>
          {vista === 'lista'
            ? (
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none' }}>
                <button className="chip" aria-pressed={filtro === 'cuidado'} onClick={() => setFiltro('cuidado')} aria-label={`Precisam de cuidado: ${precisam.length}`}>Precisam · {precisam.length}</button>
                <button className="chip" aria-pressed={filtro === 'recentes'} onClick={() => setFiltro('recentes')}>Recentes · {doRecente.length}</button>
                <button className="chip" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}>Todos · {itens.length}</button>
              </div>
            )
            : <span className="sub">Quanto mais escuro, mais tempo sem abrir.</span>}
        </div>

        {vista === 'lista'
          ? <Fila itens={filtro === 'todos' ? itens : filtro === 'recentes' ? doRecente : precisam} todos={itens} cuidados={cuidados} filtro={filtro}
              recente={filtro === 'recentes' ? rec : undefined} h={h} />
          : <Estante itens={itens} intervalo={intervalo} />}
      </div>
    </Pagina>
  );
}

/** Ícones do último cuidado (mesmos do histórico do jogo), menores para caber no celular. */
function UltimoCuidado({ c }: { c: Cuidado }) {
  const feitas = ACOES.filter((a) => c[a]);
  return (
    <span className="hist-acoes mini" role="img"
      aria-label={`Último cuidado: ${feitas.length ? feitas.map((a) => NOME_ACAO[a].toLowerCase()).join(', ') : 'anotação'}`}>
      {ACOES.map((a) => <span key={a} className={`hist-acao${c[a] ? ' feita' : ''}`}><Icone n={ICONE_ACAO[a]} t={13} /></span>)}
    </span>
  );
}

function Fila({ itens, todos, cuidados, filtro, recente, h }: { itens: ItemRodizio[]; todos: ItemRodizio[]; cuidados: Cuidado[]; filtro: Filtro; recente?: Map<string, Cuidado>; h: string }) {
  const existe = new Set(todos.map((i) => i.jogo.nome));
  const [sel, setSelBruto] = useState(() => new Set([...selecaoGuardada].filter((n) => existe.has(n))));
  const setSel = (s: Set<string>) => { selecaoGuardada = s; setSelBruto(s); };
  const alternar = (n: string) => { const s = new Set(sel); if (!s.delete(n)) s.add(n); setSel(s); };
  const todosVisiveis = itens.length > 0 && itens.every((i) => sel.has(i.jogo.nome));
  const marcarVisiveis = () => {
    const s = new Set(sel);
    for (const i of itens) if (todosVisiveis) s.delete(i.jogo.nome); else s.add(i.jogo.nome);
    setSel(s);
  };
  const ordem = todos.map((i) => i.jogo.nome).filter((n) => sel.has(n));
  const ultimo = useMemo(
    () => new Map(itens.flatMap((i) => { const c = ultimoCuidado(cuidados, i.jogo.nome); return c ? [[i.jogo.nome, c] as const] : []; })),
    [itens, cuidados],
  );

  return (
    <section aria-label="Fila de rodízio" className="cartao" style={{ padding: 0, overflow: 'clip' }}>
      {itens.length > 0 && (
        <label className="marcar" style={{ padding: '4px 16px' }}>
          <input type="checkbox" checked={todosVisiveis} onChange={marcarVisiveis} />
          {todosVisiveis ? 'Desmarcar todos' : 'Marcar todos'}
        </label>
      )}
      <ul className="lista fila">
        {[...itens.filter((i) => i.novo), ...itens.filter((i) => !i.novo)].map((i, k, todosOrdenados) => (
          <Fragment key={i.jogo.nome}>
          {k > 0 && !i.novo && todosOrdenados[k - 1].novo && <li className="divisor" role="separator"><span>Em rodízio</span></li>}
          <li className={sel.has(i.jogo.nome) ? 'marcado' : undefined}>
            <label className="marcar">
              <input type="checkbox" checked={sel.has(i.jogo.nome)} onChange={() => alternar(i.jogo.nome)} aria-label={`Selecionar ${i.jogo.nome}`} />
            </label>
            <span className={`ponto ${i.novo ? 'novo' : i.status}`} role="img" aria-label={i.novo ? 'Novo' : NOME_STATUS[i.status]} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <a className="nome" href={link('jogo', i.jogo.nome)}>{i.jogo.nome}</a>
              <div className="apoio">
                {recente?.has(i.jogo.nome) ? quando(recente.get(i.jogo.nome)!.data, h) : i.novo ? `Novo · comprado em ${i.jogo.compraData ? diaMes(i.jogo.compraData) : "?"}` : i.ref ? `${i.dias} dias · ${i.status === 'vencido' ? 'venceu' : 'vence'} ${diaMes(i.vence!)}` : 'Nunca aberto'}
              </div>
            </div>
            {ultimo.get(i.jogo.nome) && <UltimoCuidado c={ultimo.get(i.jogo.nome)!} />}
          </li>
          </Fragment>
        ))}
        {itens.length === 0 && (
          <li className="sub" style={{ padding: 20 }}>
            {filtro === 'cuidado' ? 'Nenhum jogo precisa de cuidado agora.' : filtro === 'recentes' ? 'Nenhum cuidado nos últimos 3 dias.' : 'Nenhum jogo no rodízio.'}
          </li>
        )}
      </ul>
      {sel.size > 0 && (
        <div className="barra-selecao" role="region" aria-label="Jogos selecionados">
          <span><strong>{sel.size}</strong> {sel.size === 1 ? 'selecionado' : 'selecionados'}</span>
          <button className="btn-disc" onClick={() => setSel(new Set())}>Limpar</button>
          <a className="btn" href={link('lote', ...ordem)}>Registrar</a>
        </div>
      )}
    </section>
  );
}

const FAIXAS = ['f0', 'f1', 'f2', 'f3'];
function Estante({ itens, intervalo }: { itens: ItemRodizio[]; intervalo: number }) {
  const [ordem, setOrdem] = useState<'antigos' | 'az' | 'novos'>('antigos');
  const lista = ordem === 'antigos' ? itens
    : ordem === 'novos' ? [...itens].reverse()
    : [...itens].sort((a, b) => a.jogo.nome.localeCompare(b.jogo.nome, 'pt-BR'));
  const t = intervalo / 3;
  const legenda = [`0–${Math.ceil(t) - 1} dias`, `${Math.ceil(t)}–${Math.ceil(2 * t) - 1} dias`, `${Math.ceil(2 * t)}–${intervalo - 1} dias (em breve)`, `${intervalo}+ dias (vencido)`];
  const qtd = (f: number) => itens.filter((i) => faixa(i.dias, intervalo) === f).length;
  return (
    <section aria-label="Estante" className="pilha">
      <Segmentado rotulo="Ordenar" valor={ordem} onChange={setOrdem} opcoes={[['antigos', 'Mais antigos'], ['az', 'A–Z'], ['novos', 'Mais novos']]} />
      <ul aria-label="Legenda" className="lista linha-flex" style={{ gap: '8px 24px' }}>
        {legenda.map((l, f) => (
          <li key={l} className="linha-flex" style={{ fontSize: 14 }}>
            <span className={`amostra ${FAIXAS[f]}`} />
            <span>{l}</span><span className="sub">{qtd(f)} {qtd(f) === 1 ? 'jogo' : 'jogos'}</span>
          </li>
        ))}
      </ul>
      <ul aria-label="Jogos em rodízio" className="lista estante">
        {lista.map((i) => (
          <li key={i.jogo.nome}>
            <a className={`tile ${FAIXAS[faixa(i.dias, intervalo)]}`} href={link('jogo', i.jogo.nome)}>
              <span style={{ fontWeight: 600, lineHeight: 1.25 }}>{i.jogo.nome}</span>
              <span style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <span className="num" style={{ fontSize: 22 }}>{i.dias}<span style={{ fontFamily: 'Inter', fontWeight: 500, fontSize: 13 }}> dias</span></span>
                <span style={{ fontSize: 12, fontWeight: 600 }}>{i.status === 'breve' ? 'em breve' : i.status === 'vencido' ? 'vencido' : ''}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
