// Acervo: sem prancheta no design; lista simples com busca, usando os componentes das outras telas.
import { useState } from 'react';
import { useDados } from '../dados';
import { dataBR, hoje, rodizio, reais, vendido } from '../regras';
import { Pagina, Selo, link } from '../ui';

export default function Acervo() {
  const { jogos, cuidados, intervalo, exemplo } = useDados();
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<'tenho' | 'vendidos' | 'todos'>('tenho');
  const status = new Map(rodizio(jogos, cuidados, intervalo, hoje()).map((i) => [i.jogo.nome, i.status]));
  const b = busca.trim().toLowerCase();
  const lista = jogos.filter((j) =>
    (filtro === 'todos' || (filtro === 'vendidos') === vendido(j)) && j.nome.toLowerCase().includes(b));
  const qtd = (f: typeof filtro) => jogos.filter((j) => f === 'todos' || (f === 'vendidos') === vendido(j)).length;

  return (
    <Pagina secao="acervo" acao={{ rotulo: 'Novo jogo', href: link('novo') }}>
      <div className="pilha" style={{ gap: 20 }}>
        <div className="linha-flex" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
          <div>
            <h1>Acervo</h1>
            <p className="sub">Todos os jogos, com compra e venda.</p>
          </div>
          <a className="btn" href={link('novo')}>Novo jogo</a>
        </div>
        <div className="linha-flex" style={{ gap: 12 }}>
          <input className="entrada" type="search" aria-label="Buscar jogo" placeholder="Buscar jogo" value={busca}
            onChange={(e) => setBusca(e.target.value)} style={{ flex: '1 1 240px', width: 'auto' }} />
          <div className="linha-flex">
            {([['tenho', 'Tenho'], ['vendidos', 'Vendidos'], ['todos', 'Todos']] as const).map(([v, nome]) => (
              <button key={v} className="chip" aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{nome} · {qtd(v)}</button>
            ))}
          </div>
        </div>
        <section className="cartao" style={{ padding: 0, overflow: 'hidden' }}>
          <ul className="lista fila">
            {lista.map((j) => {
              const s = status.get(j.nome);
              return (
                <li key={j.nome} style={{ borderTop: 0, borderBottom: '1px solid var(--linha-fraca)' }}>
                  <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                    <a className="nome" href={link('jogo', j.nome)}>{j.nome}</a>
                    <div className="apoio">
                      Comprado {dataBR(j.compraData)}{j.compraValor ? ` · R$ ${reais(j.compraValor)}` : ''}
                      {vendido(j) && ` · vendido ${dataBR(j.vendaData)}${j.vendaValor ? ` por R$ ${reais(j.vendaValor)}` : ''}`}
                    </div>
                  </div>
                  {s ? <Selo s={s} /> : <span className="status neutro">{vendido(j) ? 'Vendido' : 'Fora do rodízio'}</span>}
                </li>
              );
            })}
            {lista.length === 0 && <li className="sub">Nenhum jogo encontrado.</li>}
          </ul>
        </section>
        <p className="apoio">
          {exemplo ? 'Dados de exemplo. ' : 'Dados da planilha. '}
          <a href={link('conectar')}>{exemplo ? 'Conectar a planilha' : 'Configurar conexão'}</a>
        </p>
      </div>
    </Pagina>
  );
}
