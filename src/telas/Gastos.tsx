// 3A Gastos: um cartão por ano; o ano abre nos meses e o mês abre nos jogos comprados e vendidos.
// A mesma tela no celular e no computador.
import { useState } from 'react';
import { useDados } from '../dados';
import { MESES, MESES_CURTOS, diaMes, gastos, hoje, reais, ultimosAnos, type Jogo, type Mensal } from '../regras';
import { Icone, Pagina, link } from '../ui';

const soma = (a: number[]) => a.reduce((s, x) => s + x, 0);
/** Saldo = compras − vendas; negativo quando se vendeu mais do que se comprou. */
const saldo = (n: number) => { const r = Math.round(n * 100) / 100; return `${r < 0 ? '−' : ''}R$ ${reais(Math.abs(r))}`; };

const PERIODOS = [[5, 'Últimos 5 anos'], [10, 'Últimos 10 anos'], [0, 'Todo o período']] as const;
const COMPRAS = 'var(--compras)', VENDAS = 'var(--vendas)';

export default function Gastos() {
  const { jogos } = useDados();
  const h = hoje();
  const atual = +h.slice(0, 4);
  const [periodo, setPeriodo] = useState<number>(5);
  const [aberto, setAberto] = useState<number | null>(null);
  // "Todo o período" começa no ano da compra ou venda mais antiga
  const primeiro = Math.min(atual, ...jogos.flatMap((j) => [j.compraData, j.vendaData]).filter((d): d is string => !!d).map((d) => +d.slice(0, 4)));
  const anos = ultimosAnos(h, periodo || atual - primeiro + 1).reverse();
  const dados = gastos(jogos, anos);
  // mesma escala em todos os anos, para poder compará-los
  const max = Math.max(1, ...anos.flatMap((a) => [soma(dados[a].compras), soma(dados[a].vendas)]));
  const tc = soma(anos.map((a) => soma(dados[a].compras)));
  const tv = soma(anos.map((a) => soma(dados[a].vendas)));
  const nomePeriodo = PERIODOS.find(([v]) => v === periodo)![1];

  return (
    <Pagina secao="gastos">
      <div className="pilha gastos" style={{ gap: 14 }}>
        <div>
          <h1>Gastos</h1>
          <p className="sub">Toque num ano para ver os meses.</p>
        </div>
        <div className="linha-flex" style={{ gap: 12, justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <select className="entrada" aria-label="Período" value={periodo} onChange={(e) => { setPeriodo(+e.target.value); setAberto(null); }} style={{ width: 'auto', flex: '1 1 180px', maxWidth: 280 }}>
            {PERIODOS.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
          </select>
          <span className="linha-flex apoio" style={{ gap: 14 }}><Legenda cor={COMPRAS} nome="Compras" /><Legenda cor={VENDAS} nome="Vendas" /></span>
        </div>

        {anos.map((a) => (
          <Ano key={a} ano={a} d={dados[a]} max={max} jogos={jogos} aberto={aberto === a} alternar={() => setAberto(aberto === a ? null : a)} />
        ))}

        <p role="status" className="cartao apoio" style={{ padding: '12px 16px', borderRadius: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 16px' }}>
          <span>Total · {nomePeriodo}</span>
          <span>Compras <b>R$ {reais(tc)}</b> · Vendas <b>R$ {reais(tv)}</b> · Saldo <b>{saldo(tc - tv)}</b></span>
        </p>
      </div>
    </Pagina>
  );
}

const Legenda = ({ cor, nome }: { cor: string; nome: string }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: cor }} />{nome}</span>
);

const Trilho = ({ v, max, cor, fundo }: { v: number; max: number; cor: string; fundo: string }) => (
  <span style={{ display: 'block', height: 8, borderRadius: 4, background: fundo }}>
    {v > 0 && <span style={{ display: 'block', height: 8, borderRadius: 4, background: cor, width: `${Math.max(2, (v / max) * 100)}%` }} />}
  </span>
);

const FUNDO = '#DDE5E2', FUNDO_ABERTO = 'var(--acento-trilho)';

function Ano({ ano, d, max, jogos, aberto, alternar }: { ano: number; d: Mensal; max: number; jogos: Jogo[]; aberto: boolean; alternar: () => void }) {
  const [mes, setMes] = useState<number | null>(null);
  const tc = soma(d.compras), tv = soma(d.vendas);
  const semMovimento = tc === 0 && tv === 0;
  const maxMes = Math.max(1, ...d.compras, ...d.vendas);
  const id = `ano-${ano}`;

  const movimentos = (m: number) => {
    const ym = `${ano}-${String(m + 1).padStart(2, '0')}`;
    return [
      ...jogos.filter((j) => j.compraValor && j.compraData?.startsWith(ym)).map((j) => ({ j, tipo: 'compra' as const, data: j.compraData!, valor: j.compraValor! })),
      ...jogos.filter((j) => j.vendaValor && j.vendaData?.startsWith(ym)).map((j) => ({ j, tipo: 'venda' as const, data: j.vendaData!, valor: j.vendaValor! })),
    ].sort((a, b) => a.data.localeCompare(b.data) || a.j.nome.localeCompare(b.j.nome, 'pt-BR'));
  };

  const cabeca = (
    <>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <b style={{ fontSize: 16 }}>{ano}</b>
        {semMovimento
          ? <span className="apoio" style={{ marginLeft: 'auto' }}>Sem movimento</span>
          : <span style={{ marginLeft: 'auto', fontSize: 14 }}>Saldo <b style={{ fontSize: 15 }}>{saldo(tc - tv)}</b></span>}
        {!semMovimento && <Icone n={aberto ? 'cima' : 'baixo'} t={18} />}
      </span>
      {!semMovimento && (
        <span style={{ display: 'grid', gridTemplateColumns: '1fr 92px', alignItems: 'center', gap: '5px 10px', marginTop: 6 }}>
          <Trilho v={tc} max={max} cor={COMPRAS} fundo={aberto ? FUNDO_ABERTO : FUNDO} /><span style={{ textAlign: 'right', fontSize: 13 }}>{reais(tc)}</span>
          <Trilho v={tv} max={max} cor={VENDAS} fundo={aberto ? FUNDO_ABERTO : FUNDO} /><span style={{ textAlign: 'right', fontSize: 13 }}>{tv > 0 ? reais(tv) : '–'}</span>
        </span>
      )}
    </>
  );
  const estiloCabeca = { display: 'block', width: '100%', padding: '10px 14px', textAlign: 'left', border: 0, background: aberto ? 'var(--acento-suave)' : 'transparent', font: 'inherit', color: 'inherit', cursor: 'pointer' } as const;

  return (
    <section className="cartao" aria-label={`Gastos de ${ano}`}
      style={{ padding: 0, overflow: 'clip', borderColor: aberto ? 'var(--acento)' : undefined, boxShadow: aberto ? '0 0 0 1px var(--acento)' : undefined }}>
      {semMovimento
        ? <div style={{ ...estiloCabeca, cursor: 'default' }}>{cabeca}</div>
        : <button style={estiloCabeca} aria-expanded={aberto} aria-controls={id} onClick={alternar}
            aria-label={`${ano}: compras R$ ${reais(tc)}, vendas R$ ${reais(tv)}, saldo ${saldo(tc - tv)}`}>{cabeca}</button>}

      {aberto && (
        <ul id={id} className="lista">
          {MESES_CURTOS.map((m, i) => {
            const c = d.compras[i], v = d.vendas[i];
            const linha = { display: 'grid', gridTemplateColumns: '36px 1fr auto 18px', alignItems: 'center', gap: 10, width: '100%', padding: '8px 14px', minHeight: 44, textAlign: 'left', border: 0, background: 'transparent', font: 'inherit', color: 'inherit' } as const;
            const aberta = mes === i;
            return (
              <li key={m} style={{ borderTop: '1px solid var(--linha-fraca)' }}>
                {c === 0 && v === 0
                  ? <div style={{ ...linha, gridTemplateColumns: '36px 1fr auto 18px', color: 'var(--tinta-3)' }}><span>{m}</span><span /><span>–</span><span /></div>
                  : (
                    <button style={{ ...linha, cursor: 'pointer', background: aberta ? 'var(--fundo)' : 'transparent' }} aria-expanded={aberta} onClick={() => setMes(aberta ? null : i)}
                      aria-label={`${MESES[i]}: compras R$ ${reais(c)}, vendas R$ ${reais(v)}`}>
                      <b>{m}</b>
                      <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {c > 0 && <Trilho v={c} max={maxMes} cor={COMPRAS} fundo="transparent" />}
                        {v > 0 && <Trilho v={v} max={maxMes} cor={VENDAS} fundo="transparent" />}
                      </span>
                      <span style={{ textAlign: 'right', fontSize: 14 }}>
                        {c > 0 && <span style={{ display: 'block' }}>{reais(c)}</span>}
                        {v > 0 && <span style={{ display: 'block', color: 'var(--vendas-texto)' }}>−{reais(v)}</span>}
                      </span>
                      <Icone n={aberta ? 'cima' : 'baixo'} t={18} />
                    </button>
                  )}
                {aberta && (
                  <ul className="lista" style={{ padding: '2px 14px 12px', background: 'var(--fundo)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {movimentos(i).map((x) => (
                      <li key={x.tipo + x.j.nome} style={{ display: 'grid', gridTemplateColumns: '40px 1fr auto', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'var(--superficie)', border: '1px solid var(--linha)', borderRadius: 10 }}>
                        <span className="apoio" style={{ fontVariantNumeric: 'tabular-nums' }}>{diaMes(x.data)}</span>
                        <span style={{ minWidth: 0 }}>
                          <a href={link('jogo', x.j.nome)} style={{ fontWeight: 600, fontSize: 14 }}>{x.j.nome}</a>
                          <span style={{ display: 'block', fontSize: 12, fontWeight: 500, color: x.tipo === 'compra' ? 'var(--acento-texto)' : 'var(--vendas-texto)' }}>{x.tipo === 'compra' ? 'Compra' : 'Venda'}</span>
                        </span>
                        <span style={{ fontSize: 14, color: x.tipo === 'venda' ? 'var(--vendas-texto)' : undefined }}>{x.tipo === 'venda' && '−'}{reais(x.valor)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
