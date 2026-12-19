// 2B Registrar os jogos marcados na fila de uma vez: a data é a mesma, mas cada jogo tem suas ações e sua observação.
import { useState } from 'react';
import { registrarCuidados, useDados } from '../dados';
import { ACOES, dataBR, diasEntre, hoje, somarDias, ultima, type Acao } from '../regras';
import { Tela, trocar, voltar } from '../ui';
import { limparSelecao } from './Rodizio';

const CURTO: Record<Acao, string> = { abertura: 'Abertura', silica: 'Sílica', limpeza: 'Tratamento' };
const PADRAO: Record<Acao, boolean> = { abertura: true, silica: true, limpeza: false };
type Item = { acoes: Record<Acao, boolean>; obs: string };

export default function RegistrarLote({ nomes }: { nomes: string[] }) {
  const { jogos, cuidados } = useDados();
  const h = hoje();
  const lista = nomes.filter((n) => jogos.some((j) => j.nome === n));
  const [quando, setQuando] = useState<'hoje' | 'ontem' | 'outra'>('hoje');
  const [outra, setOutra] = useState(h);
  const [itens, setItens] = useState<Record<string, Item>>(() => Object.fromEntries(lista.map((n) => [n, { acoes: { ...PADRAO }, obs: '' }])));
  const data = quando === 'hoje' ? h : quando === 'ontem' ? somarDias(h, -1) : outra;

  const mudar = (n: string, parcial: Partial<Item>) => setItens({ ...itens, [n]: { ...itens[n], ...parcial } });
  // "Em todos": acesa quando todos os jogos têm a ação; tocar liga ou desliga em todos
  const emTodos = (a: Acao) => lista.every((n) => itens[n].acoes[a]);
  const aplicar = (a: Acao) => {
    const v = !emTodos(a);
    setItens(Object.fromEntries(lista.map((n) => [n, { ...itens[n], acoes: { ...itens[n].acoes, [a]: v } }])));
  };
  const semAcao = lista.filter((n) => !ACOES.some((a) => itens[n].acoes[a]));
  const pode = lista.length > 0 && !!data && semAcao.length === 0;

  const salvar = () => {
    registrarCuidados(lista.map((jogo) => ({ jogo, data, ...itens[jogo].acoes, obs: itens[jogo].obs.trim() })));
    limparSelecao();
    trocar();
  };

  return (
    <Tela titulo="Registrar jogos marcados" onVoltar={() => voltar()} rodape={
      <>
        {semAcao.length > 0 && <p className="apoio" style={{ textAlign: 'center' }}>Marque ao menos uma ação em {semAcao.join(', ')}.</p>}
        <button className="btn btn-grande" disabled={!pode} onClick={salvar}>
          {lista.length === 1 ? 'Registrar 1 jogo' : `Registrar ${lista.length} jogos`}
        </button>
      </>
    }>
      {lista.length === 0
        ? <p className="sub">Nenhum jogo marcado. Volte ao rodízio e marque os jogos na fila.</p>
        : (
          <>
            <div className="campo">
              <span id="quando" className="rotulo">Quando</span>
              <div role="group" aria-labelledby="quando" style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="opcao" aria-pressed={quando === 'hoje'} onClick={() => setQuando('hoje')}>Hoje · {dataBR(h).slice(0, 5)}</button>
                <button type="button" className="opcao" aria-pressed={quando === 'ontem'} onClick={() => setQuando('ontem')}>Ontem</button>
                <button type="button" className="opcao" aria-pressed={quando === 'outra'} onClick={() => setQuando('outra')}>Outra data</button>
              </div>
              {quando === 'outra' && <input type="date" aria-label="Data" value={outra} max={h} onChange={(e) => setOutra(e.target.value)} className="entrada" />}
            </div>

            <div className="campo">
              <span id="todos" className="rotulo">Em todos os jogos</span>
              <div role="group" aria-labelledby="todos" style={{ display: 'flex', gap: 8 }}>
                {ACOES.map((a) => <button key={a} type="button" className="opcao" aria-pressed={emTodos(a)} onClick={() => aplicar(a)}>{CURTO[a]}</button>)}
              </div>
              <p className="apoio">Depois ajuste o que foi diferente em cada jogo.</p>
            </div>

            <ul className="lista pilha" style={{ gap: 12 }}>
              {lista.map((n) => {
                const ult = ultima(cuidados, n, 'abertura');
                return (
                  <li key={n} className="cartao pilha" style={{ gap: 10, padding: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
                      <strong>{n}</strong>
                      <span className="apoio" style={{ flex: 'none' }}>{ult ? `${diasEntre(ult, h)} dias` : 'sem abertura'}</span>
                    </div>
                    <div role="group" aria-label={`O que foi feito em ${n}`} style={{ display: 'flex', gap: 8 }}>
                      {ACOES.map((a) => (
                        <button key={a} type="button" className="opcao" aria-pressed={itens[n].acoes[a]}
                          onClick={() => mudar(n, { acoes: { ...itens[n].acoes, [a]: !itens[n].acoes[a] } })}>{CURTO[a]}</button>
                      ))}
                    </div>
                    <input className="entrada" aria-label={`Observação de ${n}`} placeholder="Observação (opcional)" value={itens[n].obs}
                      onChange={(e) => mudar(n, { obs: e.target.value })} />
                  </li>
                );
              })}
            </ul>
          </>
        )}
    </Tela>
  );
}
