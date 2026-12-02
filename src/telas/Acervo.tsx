// Acervo: sem prancheta no design; lista simples com busca, usando os componentes das outras telas.
import { useState } from 'react';
import { useDados } from '../dados';
import { dataBR, hoje, rodizio, reais, ultima, vendido, type Jogo } from '../regras';
import { Pagina, Selo, link } from '../ui';

type Info = { j: Jogo; abertura?: string };
// Cada ordem compara um campo; jogos sem o campo (sem preço, nunca aberto) ficam sempre no fim.
const ORDENS = {
  az: { nome: 'Nome (A–Z)' },
  za: { nome: 'Nome (Z–A)' },
  aberturaAntiga: { nome: 'Abertura mais antiga', campo: (i: Info) => i.abertura, sentido: 1 },
  aberturaRecente: { nome: 'Abertura mais recente', campo: (i: Info) => i.abertura, sentido: -1 },
  compraRecente: { nome: 'Compra mais recente', campo: (i: Info) => i.j.compraData, sentido: -1 },
  compraAntiga: { nome: 'Compra mais antiga', campo: (i: Info) => i.j.compraData, sentido: 1 },
  precoMaior: { nome: 'Maior preço', campo: (i: Info) => i.j.compraValor, sentido: -1 },
  precoMenor: { nome: 'Menor preço', campo: (i: Info) => i.j.compraValor, sentido: 1 },
  vendaRecente: { nome: 'Venda mais recente', campo: (i: Info) => i.j.vendaData, sentido: -1 },
} as const;
type Ordem = keyof typeof ORDENS;
const CHAVE_ORDEM = 'bgm.acervo.ordem';
const ordemSalva = (): Ordem => {
  try { const o = localStorage.getItem(CHAVE_ORDEM); if (o && o in ORDENS) return o as Ordem; } catch { /* sem armazenamento */ }
  return 'az';
};

function ordenar(lista: Info[], ordem: Ordem) {
  const nome = (a: Info, b: Info) => a.j.nome.localeCompare(b.j.nome, 'pt-BR');
  if (ordem === 'az') return lista.sort(nome);
  if (ordem === 'za') return lista.sort((a, b) => nome(b, a));
  const { campo, sentido } = ORDENS[ordem];
  return lista.sort((a, b) => {
    const x = campo(a), y = campo(b);
    if (x === undefined || y === undefined) return x === y ? nome(a, b) : x === undefined ? 1 : -1;
    return (x < y ? -1 : x > y ? 1 : 0) * sentido || nome(a, b);
  });
}

export default function Acervo() {
  const { jogos, cuidados, intervalo, exemplo } = useDados();
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<'tenho' | 'vendidos' | 'todos'>('tenho');
  const [ordem, setOrdemBruta] = useState<Ordem>(ordemSalva);
  const setOrdem = (o: Ordem) => { setOrdemBruta(o); try { localStorage.setItem(CHAVE_ORDEM, o); } catch { /* sem armazenamento */ } };
  const status = new Map(rodizio(jogos, cuidados, intervalo, hoje()).map((i) => [i.jogo.nome, i.status]));
  const b = busca.trim().toLowerCase();
  const lista = ordenar(jogos
    .filter((j) => (filtro === 'todos' || (filtro === 'vendidos') === vendido(j)) && j.nome.toLowerCase().includes(b))
    .map((j) => ({ j, abertura: ultima(cuidados, j.nome, 'abertura') })), ordem);
  const qtd = (f: typeof filtro) => jogos.filter((j) => f === 'todos' || (f === 'vendidos') === vendido(j)).length;

  return (
    <Pagina secao="acervo">
      <div className="pilha" style={{ gap: 20 }}>
        <div>
          <h1>Acervo</h1>
          <p className="sub">Todos os jogos, com compra e venda.</p>
        </div>
        <div className="linha-flex" style={{ gap: 12 }}>
          <input className="entrada" type="search" aria-label="Buscar jogo" placeholder="Buscar jogo" value={busca}
            onChange={(e) => setBusca(e.target.value)} style={{ flex: '1 1 240px', width: 'auto' }} />
          <div className="linha-flex">
            {([['tenho', 'Tenho'], ['vendidos', 'Vendidos'], ['todos', 'Todos']] as const).map(([v, nome]) => (
              <button key={v} className="chip" aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{nome} · {qtd(v)}</button>
            ))}
          </div>
          <label className="linha-flex" style={{ gap: 8, flex: '1 1 240px' }}>
            <span className="apoio" style={{ flex: 'none' }}>Ordenar por</span>
            <select className="entrada" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} style={{ flex: 1, width: 'auto', minWidth: 0 }}>
              {Object.entries(ORDENS).map(([v, o]) => <option key={v} value={v}>{o.nome}</option>)}
            </select>
          </label>
        </div>
        <section className="cartao" style={{ padding: 0, overflow: 'clip' }}>
          <ul className="lista fila">
            {lista.map(({ j, abertura }) => {
              const s = status.get(j.nome);
              return (
                <li key={j.nome} style={{ borderTop: 0, borderBottom: '1px solid var(--linha-fraca)' }}>
                  <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                    <a className="nome" href={link('jogo', j.nome)}>{j.nome}</a>
                    <div className="apoio">
                      Comprado {dataBR(j.compraData)}{j.compraValor ? ` · R$ ${reais(j.compraValor)}` : ''}
                      {vendido(j) && ` · vendido ${dataBR(j.vendaData)}${j.vendaValor ? ` por R$ ${reais(j.vendaValor)}` : ''}`}
                    </div>
                    <div className="apoio">{abertura ? `Última abertura ${dataBR(abertura)}` : 'Nunca aberto'}</div>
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
