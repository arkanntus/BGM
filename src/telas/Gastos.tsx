// 3A Colunas por mês + 3B Mapa de calor, na mesma página. No celular abre no mapa.
import { useEffect, useState } from 'react';
import { useDados } from '../dados';
import { MESES, MESES_CURTOS, gastos, hoje, reais, ultimosAnos, type Jogo, type Mensal } from '../regras';
import { Pagina, Segmentado, link } from '../ui';

const soma = (a: number[]) => a.reduce((s, x) => s + x, 0);
const maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

const PERIODOS = [[5, 'Últimos 5 anos'], [10, 'Últimos 10 anos'], [0, 'Todo o período']] as const;

function useLargo() {
  const [mq] = useState(() => matchMedia('(min-width: 768px)'));
  const [largo, setLargo] = useState(mq.matches);
  useEffect(() => {
    const f = () => setLargo(mq.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, [mq]);
  return largo;
}

export default function Gastos() {
  const { jogos } = useDados();
  const h = hoje();
  const atual = +h.slice(0, 4);
  const [periodo, setPeriodo] = useState<number>(5);
  // "Todo o período" começa no ano da compra ou venda mais antiga
  const primeiro = Math.min(atual, ...jogos.flatMap((j) => [j.compraData, j.vendaData]).filter((d): d is string => !!d).map((d) => +d.slice(0, 4)));
  const anos = ultimosAnos(h, periodo || atual - primeiro + 1);
  const dados = gastos(jogos, anos);
  const largo = useLargo();
  const [vista, setVista] = useState<'colunas' | 'mapa'>('colunas');
  const [sel, setSel] = useState({ ano: atual, mes: +h.slice(5, 7) - 1 });
  // ao encurtar o período, o ano escolhido pode sair da lista
  const selVisivel = anos.includes(sel.ano) ? sel : { ...sel, ano: atual };
  const props = { dados, anos, sel: selVisivel, setSel };

  return (
    <Pagina secao="gastos">
      <div className="pilha" style={{ gap: 20 }}>
        <div>
          <h1>Gastos</h1>
          <p className="sub">Compras e vendas mês a mês.</p>
        </div>
        <div className="linha-flex" style={{ gap: 12 }}>
          <select className="entrada" aria-label="Período" value={periodo} onChange={(e) => setPeriodo(+e.target.value)} style={{ width: 'auto', flex: largo ? 'none' : 1 }}>
            {PERIODOS.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
          </select>
          {largo && (
            <div style={{ width: 280 }}>
              <Segmentado rotulo="Visualização" valor={vista} onChange={setVista} opcoes={[['colunas', 'Colunas'], ['mapa', 'Mapa']]} />
            </div>
          )}
        </div>
        {!largo ? <Lista {...props} jogos={jogos} />
          : vista === 'colunas' ? <Colunas {...props} titulo={PERIODOS.find(([v]) => v === periodo)![1]} />
          : <Mapa {...props} />}
      </div>
    </Pagina>
  );
}

type Props = { dados: Record<number, Mensal>; anos: number[]; sel: { ano: number; mes: number }; setSel: (s: { ano: number; mes: number }) => void };

// Celular: anos em botões no topo e um mês por linha; tocar no mês mostra os jogos comprados e vendidos nele.
function Lista({ dados, anos, sel, setSel, jogos }: Props & { jogos: Jogo[] }) {
  const [aberto, setAberto] = useState<number | null>(null);
  const d = dados[sel.ano];
  const tc = soma(d.compras), tv = soma(d.vendas);
  const max = Math.max(1, ...d.compras, ...d.vendas);
  const doMes = (data: string | undefined, mes: number) => data?.startsWith(`${sel.ano}-${String(mes + 1).padStart(2, '0')}`);
  const barra = (v: number, cor: string) => v > 0 && <span style={{ display: 'block', height: 8, borderRadius: 4, background: cor, width: `${Math.max(3, (v / max) * 100)}%` }} />;
  const lin = { display: 'grid', gridTemplateColumns: '36px 1fr auto', alignItems: 'center', gap: 10, width: '100%', padding: '10px 16px', textAlign: 'left', border: 0, background: 'transparent', minHeight: 44, font: 'inherit', color: 'inherit' } as const;

  return (
    <div className="pilha" style={{ gap: 14 }}>
      <div role="group" aria-label="Ano" style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {[...anos].reverse().map((a) => (
          <button key={a} className="chip" aria-pressed={a === sel.ano} onClick={() => { setSel({ ...sel, ano: a }); setAberto(null); }}>{a}</button>
        ))}
      </div>
      <div className="linha-flex apoio" role="status" style={{ gap: '4px 14px' }}>
        <Legenda cor="var(--compras)" nome={`Compras R$ ${reais(tc)}`} />
        <Legenda cor="var(--vendas)" nome={`Vendas R$ ${reais(tv)}`} />
        <span>Saldo R$ {reais(tc - tv)}</span>
      </div>
      <section className="cartao" style={{ padding: 0, overflow: 'clip' }}>
        <ul className="lista">
          {MESES_CURTOS.map((m, i) => {
            const c = d.compras[i], v = d.vendas[i];
            return (
              <li key={m} style={{ borderTop: i ? '1px solid var(--linha-fraca)' : 0 }}>
                {c === 0 && v === 0
                  ? <div style={{ ...lin, color: 'var(--tinta-3)' }}><span>{m}</span><span /><span>–</span></div>
                  : (
                    <button style={lin} aria-expanded={aberto === i} onClick={() => setAberto(aberto === i ? null : i)}
                      aria-label={`${MESES[i]}: compras R$ ${reais(c)}, vendas R$ ${reais(v)}`}>
                      <span style={{ fontWeight: 600 }}>{m}</span>
                      <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>{barra(c, 'var(--compras)')}{barra(v, 'var(--vendas)')}</span>
                      <span style={{ textAlign: 'right', fontSize: 14 }}>
                        {c > 0 && <span style={{ display: 'block' }}>{reais(c)}</span>}
                        {v > 0 && <span style={{ display: 'block', color: 'var(--vendas)' }}>−{reais(v)}</span>}
                      </span>
                    </button>
                  )}
                {aberto === i && (
                  <ul className="lista apoio" style={{ padding: '0 16px 12px 62px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {jogos.filter((j) => j.compraValor && doMes(j.compraData, i)).map((j) => (
                      <li key={'c' + j.nome}><a href={link('jogo', j.nome)}>{j.nome}</a> · comprado R$ {reais(j.compraValor!)}</li>
                    ))}
                    {jogos.filter((j) => j.vendaValor && doMes(j.vendaData, i)).map((j) => (
                      <li key={'v' + j.nome}><a href={link('jogo', j.nome)}>{j.nome}</a> · vendido R$ {reais(j.vendaValor!)}</li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const Legenda = ({ cor, nome }: { cor: string; nome: string }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: cor }} />{nome}</span>
);

function Colunas({ dados, anos, sel, setSel, titulo }: Props & { titulo: string }) {
  const [tabela, setTabela] = useState(false);
  const d = dados[sel.ano];
  const tc = soma(d.compras), tv = soma(d.vendas);
  // mesma escala em todos os anos: 200 px para a maior compra, 120 px para a maior venda
  const maxC = Math.max(1, ...anos.flatMap((a) => dados[a].compras));
  const maxV = Math.max(1, ...anos.flatMap((a) => dados[a].vendas));
  const totais = anos.map((a) => soma(dados[a].compras));
  const maxAno = Math.max(1, ...totais);
  const mc = d.compras[sel.mes], mv = d.vendas[sel.mes];

  return (
    <>
      <section aria-label="Totais do ano" className="resumo">
        <div className="cartao"><div className="apoio"><Legenda cor="var(--compras)" nome={`Compras em ${sel.ano}`} /></div><div className="num">R$ {reais(tc)}</div></div>
        <div className="cartao"><div className="apoio"><Legenda cor="var(--vendas)" nome={`Vendas em ${sel.ano}`} /></div><div className="num">R$ {reais(tv)}</div></div>
        <div className="cartao"><div className="apoio">Saldo (compras − vendas)</div><div className="num">R$ {reais(tc - tv)}</div></div>
      </section>

      <div className="colunas">
        <section aria-labelledby="gm" className="cartao">
          <div className="linha-flex" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px 16px' }}>
            <div>
              <h2 id="gm">Mês a mês em {sel.ano}</h2>
              <p className="apoio">Compras para cima, vendas para baixo. Mesma escala em todos os anos.</p>
            </div>
            <div className="linha-flex" style={{ gap: 18, fontSize: 14 }}><Legenda cor="var(--compras)" nome="Compras" /><Legenda cor="var(--vendas)" nome="Vendas" /></div>
          </div>

          {tabela
            ? (
              <div style={{ overflowX: 'auto', marginTop: 16 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead><tr><th style={{ textAlign: 'left' }}>Mês</th><th style={{ textAlign: 'right' }}>Compras</th><th style={{ textAlign: 'right' }}>Vendas</th><th style={{ textAlign: 'right' }}>Saldo</th></tr></thead>
                  <tbody>
                    {MESES.map((m, i) => (
                      <tr key={m} style={{ borderTop: '1px solid var(--linha-fraca)' }}>
                        <td style={{ padding: '8px 0' }}>{maiuscula(m)}</td>
                        <td style={{ textAlign: 'right' }}>{reais(d.compras[i])}</td>
                        <td style={{ textAlign: 'right' }}>{reais(d.vendas[i])}</td>
                        <td style={{ textAlign: 'right' }}>{reais(d.compras[i] - d.vendas[i])}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
            : (
              <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                <div aria-hidden="true" className="apoio" style={{ flex: 'none', width: 44, height: 320, position: 'relative', textAlign: 'right', fontSize: 12 }}>
                  <span style={{ position: 'absolute', right: 0, top: -8 }}>{Math.round(maxC)}</span>
                  <span style={{ position: 'absolute', right: 0, top: 192 }}>0</span>
                  <span style={{ position: 'absolute', right: 0, top: 312 }}>−{Math.round(maxV)}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
                  {[0, 200, 320].map((t) => <div key={t} aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: t, height: 1, background: t === 200 ? '#C2C2C2' : '#E7E7E7' }} />)}
                  <div style={{ position: 'relative', display: 'flex', gap: 4 }}>
                    {MESES_CURTOS.map((m, i) => {
                      const ativo = sel.mes === i;
                      return (
                        <button key={m} className="col" aria-pressed={ativo} onClick={() => setSel({ ...sel, mes: i })}
                          aria-label={`${MESES[i]}: compras R$ ${reais(d.compras[i])}, vendas R$ ${reais(d.vendas[i])}`}
                          style={{ flex: 1, minWidth: 0, padding: 0, border: 0, borderRadius: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', background: ativo ? 'var(--acento-suave)' : 'transparent' }}>
                          <span style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', width: '100%', height: 200 }}>
                            <span style={{ width: 'min(24px, 70%)', borderRadius: '4px 4px 0 0', background: 'var(--compras)', height: (d.compras[i] / maxC) * 200 }} />
                          </span>
                          <span style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center', width: '100%', height: 120 }}>
                            <span style={{ width: 'min(24px, 70%)', borderRadius: '0 0 4px 4px', background: 'var(--vendas)', height: (d.vendas[i] / maxV) * 120 }} />
                          </span>
                          <span style={{ padding: '8px 0 6px', fontSize: 13, color: 'var(--tinta-3)', fontWeight: ativo ? 600 : 400 }}>{m}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

          <div role="status" className="linha-flex" style={{ marginTop: 14, justifyContent: 'space-between', gap: '8px 20px', padding: '14px 16px', borderRadius: 12, background: 'var(--fundo)' }}>
            <span style={{ fontWeight: 600 }}>{maiuscula(MESES[sel.mes])} de {sel.ano}</span>
            <span style={{ color: 'var(--tinta-3)' }}>Compras R$ {reais(mc)} · Vendas R$ {reais(mv)} · Saldo R$ {reais(mc - mv)}</span>
          </div>
          <button className="chip" style={{ marginTop: 12, borderRadius: 10 }} onClick={() => setTabela(!tabela)}>{tabela ? 'Ver como gráfico' : 'Ver como tabela'}</button>
        </section>

        <aside>
          <section aria-labelledby="anos" className="cartao" style={{ padding: '20px 20px 14px' }}>
            <h2 id="anos" style={{ fontSize: 18 }}>{titulo}</h2>
            <p className="apoio" style={{ margin: '2px 0 12px' }}>Total de compras por ano.</p>
            <ul className="lista pilha" style={{ gap: 4 }}>
              {anos.map((a, i) => {
                const ativo = a === sel.ano;
                return (
                  <li key={a}>
                    <button aria-pressed={ativo} onClick={() => setSel({ ...sel, ano: a })}
                      style={{ width: '100%', minHeight: 56, padding: '8px 12px', borderRadius: 12, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'center', border: `2px solid ${ativo ? 'var(--acento)' : 'transparent'}`, background: ativo ? 'var(--acento-suave)' : 'var(--superficie)' }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 14 }}>
                        <span style={{ fontWeight: 600 }}>{a}</span>
                        <span>R$ {reais(totais[i])}</span>
                      </span>
                      <span style={{ display: 'block', width: '100%', height: 8, borderRadius: 4, background: '#DDE5E2' }}>
                        <span style={{ display: 'block', height: 8, borderRadius: 4, background: 'var(--compras)', width: `${Math.max(2, (totais[i] / maxAno) * 100)}%` }} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}

const RAMPAS = {
  compras: [['#DDF1EF', 'var(--tinta)'], ['#B5E1DC', 'var(--tinta)'], ['#6FC3BB', 'var(--tinta)'], ['#00796F', '#FFFFFF']],
  vendas: [['#FBE3D3', 'var(--tinta)'], ['#F6BE9B', 'var(--tinta)'], ['#EC8F58', 'var(--tinta)'], ['#B84A12', '#FFFFFF']],
};
const LIMITES = [100, 250, 500];

function Mapa({ dados, anos, sel, setSel }: Props) {
  const [serie, setSerie] = useState<keyof Mensal>('compras');
  const rampa = RAMPAS[serie];
  const nome = serie === 'compras' ? 'Compras' : 'Vendas';
  const grade = { display: 'grid', gridTemplateColumns: `44px repeat(${anos.length}, minmax(44px, 1fr))`, gap: 2 } as const;
  const v = dados[sel.ano][serie][sel.mes];

  return (
    <div className="pilha" style={{ maxWidth: 560 }}>
      <Segmentado rotulo="O que mostrar" valor={serie} onChange={setSerie} opcoes={[['compras', 'Compras'], ['vendas', 'Vendas']]} />
      <div className="cartao" style={{ padding: '12px 8px 8px', overflowX: 'auto' }}>
        <div role="table" aria-label={`${nome} por mês e por ano`} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div role="row" style={grade}>
            <span role="columnheader" aria-label="Mês" />
            {anos.map((a) => <span key={a} role="columnheader" style={{ padding: '4px 0 6px', textAlign: 'center', fontSize: 13, fontWeight: 600, color: 'var(--tinta-3)' }}>{a}</span>)}
          </div>
          {MESES_CURTOS.map((m, mi) => (
            <div key={m} role="row" style={{ ...grade, alignItems: 'center' }}>
              <span role="rowheader" style={{ padding: '0 4px', fontSize: 13, fontWeight: 500, color: 'var(--tinta-3)' }}>{m}</span>
              {anos.map((a) => {
                const x = dados[a][serie][mi];
                const [bg, fg] = x > 0 ? rampa[LIMITES.filter((l) => x > l).length] : ['#F1F4F3', 'var(--tinta-2)'];
                const ativo = sel.mes === mi && sel.ano === a;
                return (
                  <div key={a} role="cell">
                    <button aria-label={`${MESES[mi]} de ${a}: R$ ${reais(x)}`} aria-pressed={ativo} onClick={() => setSel({ ano: a, mes: mi })}
                      style={{ width: '100%', height: 40, padding: 0, borderRadius: 6, fontSize: 13, fontWeight: 500, color: fg, background: bg, border: ativo ? '3px solid var(--tinta)' : 0 }}>
                      {x > 0 ? Math.round(x).toLocaleString('pt-BR') : '–'}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
          <div role="row" style={{ ...grade, paddingTop: 8 }}>
            <span role="rowheader" style={{ padding: '0 4px', fontSize: 13, fontWeight: 600 }}>Total</span>
            {anos.map((a) => {
              const t = soma(dados[a][serie]);
              return <span key={a} role="cell" style={{ textAlign: 'center', fontSize: 13, fontWeight: 600 }}>{t > 0 ? Math.round(t).toLocaleString('pt-BR') : '–'}</span>;
            })}
          </div>
        </div>
      </div>
      <div role="status" className="cartao" style={{ padding: '14px 16px', borderRadius: 12 }}>
        <div style={{ fontWeight: 600 }}>{maiuscula(MESES[sel.mes])} de {sel.ano}</div>
        <div style={{ color: 'var(--tinta-3)' }}>{nome}: R$ {reais(v)}</div>
      </div>
      <div className="linha-flex" style={{ gap: 10, fontSize: 13, color: 'var(--tinta-3)' }}>
        <span>menos</span>
        <span style={{ display: 'flex', gap: 2 }}>{rampa.map(([bg]) => <span key={bg} style={{ width: 28, height: 16, borderRadius: 4, background: bg }} />)}</span>
        <span>mais</span>
      </div>
      <p className="apoio">Valores em reais, sem centavos. Faixas: até 100, até 250, até 500 e acima.</p>
    </div>
  );
}
