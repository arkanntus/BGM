// 2B Registrar o mesmo cuidado em vários jogos de uma vez.
import { useState } from 'react';
import { registrarCuidados, useDados } from '../dados';
import { ACOES, hoje, rodizio, type Acao } from '../regras';
import { Marcavel, Tela, trocar, voltar } from '../ui';

const CURTO: Record<Acao, string> = { abertura: 'Abertura', silica: 'Sílica', limpeza: 'Limpeza' };

export default function RegistrarLote() {
  const { jogos, cuidados, intervalo } = useDados();
  const h = hoje();
  const itens = rodizio(jogos, cuidados, intervalo, h);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [acoes, setAcoes] = useState<Record<Acao, boolean>>({ abertura: true, silica: false, limpeza: false });

  const alternar = (n: string) => { const s = new Set(sel); if (!s.delete(n)) s.add(n); setSel(s); };
  const n = sel.size;
  const pode = n > 0 && ACOES.some((a) => acoes[a]);
  const salvar = () => {
    registrarCuidados([...sel].map((jogo) => ({ jogo, data: h, ...acoes, obs: '' })));
    trocar();
  };

  return (
    <Tela titulo="Registrar em lote" onVoltar={() => voltar()} rodape={
      <>
        <div role="group" aria-label="O que foi feito" style={{ display: 'flex', gap: 8 }}>
          {ACOES.map((a) => (
            <button key={a} type="button" className="opcao" aria-pressed={acoes[a]} onClick={() => setAcoes({ ...acoes, [a]: !acoes[a] })}>{CURTO[a]}</button>
          ))}
        </div>
        <button className="btn btn-grande" disabled={!pode} onClick={salvar}>
          {n === 0 ? 'Marque ao menos um jogo' : n === 1 ? 'Registrar em 1 jogo' : `Registrar em ${n} jogos`}
        </button>
      </>
    }>
      <div className="pilha" style={{ gap: 12 }}>
        <p className="sub">Marque os jogos que você cuidou na mesma sessão. Cada um recebe o registro com a data de hoje.</p>
        <div className="linha-flex">
          <button className="chip" onClick={() => setSel(n === itens.length ? new Set() : new Set(itens.map((i) => i.jogo.nome)))}>
            {n === itens.length ? 'Desmarcar todos' : 'Selecionar todos'}
          </button>
        </div>
      </div>
      <ul className="lista pilha" style={{ gap: 8, marginTop: -8 }}>
        {itens.map((i) => (
          <li key={i.jogo.nome}>
            <Marcavel ligado={sel.has(i.jogo.nome)} onClick={() => alternar(i.jogo.nome)}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span>{i.jogo.nome}</span>
                <span className="apoio" style={{ fontWeight: 400, flex: 'none' }}>{i.dias} dias</span>
              </span>
            </Marcavel>
          </li>
        ))}
      </ul>
    </Tela>
  );
}
