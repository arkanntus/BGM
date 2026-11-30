// 1A Fila de rodízio + 1B Estante, na mesma página.
import { useEffect, useState } from 'react';
import { salvarIntervalo, useDados } from '../dados';
import { dataBR, diaMes, diasEntre, faixa, hoje, rodizio, type ItemRodizio, type Status } from '../regras';
import { Barra, Icone, Pagina, Segmentado, Selo, link } from '../ui';

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export default function Rodizio() {
  const { jogos, cuidados, intervalo, exemplo } = useDados();
  const h = hoje();
  const itens = rodizio(jogos, cuidados, intervalo, h);
  const [vista, setVista] = useState<'lista' | 'estante'>('lista');
  const conta = (s: Status) => itens.filter((i) => i.status === s).length;

  const futuros = itens.filter((i) => i.vence && i.vence >= h);
  const proxima = futuros.map((i) => i.vence!).sort()[0];
  const noDia = futuros.filter((i) => i.vence === proxima).length;

  return (
    <Pagina secao="" acao={{ rotulo: 'Registrar cuidado', href: link('registrar') }}>
      <div className="pilha" style={{ gap: 20 }}>
        {exemplo && (
          <p className="cartao apoio" style={{ padding: '12px 16px' }}>
            Mostrando dados de exemplo. <a href={link('conectar')}>Conectar a planilha</a>
          </p>
        )}
        <div className="linha-flex" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
          <div>
            <h1>Rodízio</h1>
            <p className="sub">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toUpperCase())}</p>
          </div>
          <div className="linha-flex">
            <a className="btn btn-sec" href={link('lote')}>Registrar vários</a>
            <a className="btn" href={link('sessao')}>Começar sessão</a>
          </div>
        </div>

        <section aria-label="Resumo" className="resumo">
          <div className="cartao">
            <div className="apoio">Em rodízio</div>
            <div className="num">{itens.length}</div>
            <div className="apoio">jogos acompanhados</div>
          </div>
          <div className="cartao">
            <div className="apoio">Próximo vencimento</div>
            <div className="num">{proxima ? diaMes(proxima) : '–'}</div>
            <div className="apoio">
              {proxima ? `em ${diasEntre(h, proxima)} dias${noDia > 1 ? ` · ${noDia} jogos no mesmo dia` : ''}` : 'nenhum à frente'}
            </div>
          </div>
          <div className="cartao">
            <div className="apoio">Vencidos</div>
            <div className="linha-flex" style={{ gap: 10 }}>
              <span className="num">{conta('vencido')}</span>
              {conta('vencido') === 0 && <span style={{ color: 'var(--acento)' }}><Icone n="ok" t={22} w={2.4} /></span>}
            </div>
            <div className="apoio">{conta('vencido') === 0 ? `nenhum passou de ${intervalo} dias` : `passaram de ${intervalo} dias`}</div>
          </div>
        </section>

        <div style={{ maxWidth: 280 }}>
          <Segmentado rotulo="Visualização" valor={vista} onChange={setVista} opcoes={[['lista', 'Lista'], ['estante', 'Estante']]} />
        </div>

        {vista === 'lista'
          ? (
            <div className="colunas">
              <Fila itens={itens} intervalo={intervalo} conta={conta} />
              <aside className="pilha" style={{ gap: 20 }}>
                <Agenda itens={futuros} />
                <Intervalo atual={intervalo} />
              </aside>
            </div>
          )
          : <Estante itens={itens} intervalo={intervalo} />}
      </div>
    </Pagina>
  );
}

function Fila({ itens, intervalo, conta }: { itens: ItemRodizio[]; intervalo: number; conta: (s: Status) => number }) {
  const [filtro, setFiltro] = useState<Status | 'todos'>('todos');
  const visiveis = filtro === 'todos' ? itens : itens.filter((i) => i.status === filtro);
  const chips: [Status | 'todos', string, number][] = [
    ['todos', 'Todos', itens.length], ['emdia', 'Em dia', conta('emdia')], ['breve', 'Em breve', conta('breve')], ['vencido', 'Vencidos', conta('vencido')],
  ];
  return (
    <section aria-labelledby="fila" className="cartao" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '20px 20px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <h2 id="fila">Fila de rodízio</h2>
          <p className="apoio">Do mais antigo para o mais recente, contando a última abertura de cada jogo.</p>
        </div>
        <div className="linha-flex">
          {chips.map(([v, nome, n]) => (
            <button key={v} className="chip" aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{nome} · {n}</button>
          ))}
        </div>
      </div>
      <ul className="lista fila">
        {visiveis.map((i) => (
          <li key={i.jogo.nome}>
            <div style={{ flex: '1 1 170px', minWidth: 0 }}>
              <a className="nome" href={link('jogo', i.jogo.nome)}>{i.jogo.nome}</a>
              <div className="apoio">{i.ref ? `Última abertura ${dataBR(i.ref)}` : 'Nunca aberto'}</div>
            </div>
            <div style={{ flex: '1 1 150px', minWidth: 0 }}>
              <div className="apoio" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span>{i.dias} de {intervalo} dias</span>
                {i.vence && <span>vence {diaMes(i.vence)}</span>}
              </div>
              <Barra s={i.status} pct={(i.dias / intervalo) * 100} />
            </div>
            <Selo s={i.status} />
            <a className="btn btn-sec" href={link('registrar', i.jogo.nome)} style={{ minHeight: 44, minWidth: 104, fontSize: 14 }}>Registrar</a>
          </li>
        ))}
        {visiveis.length === 0 && <li className="sub">Nenhum jogo neste filtro.</li>}
      </ul>
    </section>
  );
}

function Agenda({ itens }: { itens: ItemRodizio[] }) {
  const grupos = new Map<string, ItemRodizio[]>();
  for (const i of [...itens].sort((a, b) => a.vence!.localeCompare(b.vence!))) grupos.set(i.vence!, [...(grupos.get(i.vence!) ?? []), i]);
  return (
    <section aria-labelledby="agenda" className="cartao">
      <h2 id="agenda" style={{ fontSize: 18, marginBottom: 14 }}>Próximos vencimentos</h2>
      <ul className="lista pilha" style={{ gap: 14 }}>
        {[...grupos].slice(0, 4).map(([data, g]) => (
          <li key={data} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div style={{ flex: 'none', width: 56, padding: '6px 0', borderRadius: 10, background: 'var(--acento-suave)', textAlign: 'center' }}>
              <div style={{ fontSize: 12, color: 'var(--acento-texto)', fontWeight: 600, textTransform: 'uppercase' }}>
                {DIAS_SEMANA[new Date(data + 'T12:00').getDay()]}
              </div>
              <div className="num" style={{ fontSize: 17 }}>{diaMes(data)}</div>
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{g.length > 1 ? `${g.length} jogos` : g[0].jogo.nome}</div>
              <div className="apoio">
                {g.length > 1
                  ? g.slice(0, 3).map((i) => i.jogo.nome).join(', ') + (g.length > 3 ? ` e outros ${g.length - 3}` : '')
                  : `Última abertura ${dataBR(g[0].ref)}`}
              </div>
            </div>
          </li>
        ))}
        {grupos.size === 0 && <li className="sub">Nada vencendo à frente.</li>}
      </ul>
    </section>
  );
}

function Intervalo({ atual }: { atual: number }) {
  const [valor, setValor] = useState(atual);
  // grava 0,6 s depois de parar de arrastar, para não mandar um pedido por passo
  useEffect(() => {
    if (valor === atual) return;
    const t = setTimeout(() => salvarIntervalo(valor), 600);
    return () => clearTimeout(t);
  }, [valor, atual]);
  return (
    <section className="cartao">
      <label htmlFor="janela" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
        <span>Intervalo entre aberturas</span><span>{valor} dias</span>
      </label>
      <input id="janela" type="range" min={30} max={180} step={5} value={valor} onChange={(e) => setValor(+e.target.value)}
        style={{ width: '100%', margin: '14px 0 6px', accentColor: 'var(--acento)' }} />
      <div className="apoio" style={{ display: 'flex', justifyContent: 'space-between' }}><span>30</span><span>180</span></div>
      <p className="apoio" style={{ marginTop: 10 }}>Muda o vencimento de todos os jogos de uma vez.</p>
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
      <div className="linha-flex" style={{ justifyContent: 'space-between', gap: 16 }}>
        <p className="sub">Cada quadrado é um jogo. Quanto mais escuro, mais tempo sem abrir.</p>
        <Segmentado rotulo="Ordenar" valor={ordem} onChange={setOrdem} opcoes={[['antigos', 'Mais antigos'], ['az', 'A–Z'], ['novos', 'Mais novos']]} />
      </div>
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
