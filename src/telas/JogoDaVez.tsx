// 1C Jogo da vez: um jogo por vez, do mais atrasado para o mais recente.
import { useState } from 'react';
import { registrarCuidados, useDados } from '../dados';
import { ACOES, dataBR, diaMes, hoje, rodizio, ultima, type Acao } from '../regras';
import { Marcavel, Selo, Tela, link, voltar } from '../ui';

const ROTULO: Record<Acao, string> = { abertura: 'Abri e deixei respirar', silica: 'Troquei a sílica', limpeza: 'Limpei componentes e caixa' };
const INICIO: Record<Acao, boolean> = { abertura: true, silica: false, limpeza: false };

export default function JogoDaVez() {
  const { jogos, cuidados, intervalo } = useDados();
  const h = hoje();
  // a fila é fixada ao abrir a sessão, para não reordenar enquanto você registra
  const [fila] = useState(() => {
    const todos = rodizio(jogos, cuidados, intervalo, h);
    const pendentes = todos.filter((i) => i.status !== 'emdia');
    return (pendentes.length ? pendentes : todos).map((i) => i.jogo.nome);
  });
  const [pos, setPos] = useState(0);
  const [feitos, setFeitos] = useState(0);
  const [acoes, setAcoes] = useState(INICIO);

  const sair = () => voltar();
  const item = rodizio(jogos, cuidados, intervalo, h).find((i) => i.jogo.nome === fila[pos]);
  const proximo = () => { setPos(pos + 1); setAcoes(INICIO); };

  if (!item) {
    return (
      <Tela titulo="Jogo da vez" fechar onVoltar={sair}>
        <h2>Sessão concluída</h2>
        <p className="sub">{feitos} {feitos === 1 ? 'jogo registrado' : 'jogos registrados'} de {fila.length}.</p>
        <a className="btn btn-grande" href={link()}>Voltar ao rodízio</a>
      </Tela>
    );
  }

  const algum = ACOES.some((a) => acoes[a]);
  const concluir = () => {
    registrarCuidados([{ jogo: item.jogo.nome, data: h, ...acoes, obs: '' }]);
    setFeitos(feitos + 1);
    proximo();
  };

  return (
    <Tela titulo="Jogo da vez" fechar onVoltar={sair} rodape={
      <>
        <button className="btn btn-grande" disabled={!algum} onClick={concluir}>Concluir e ir para o próximo</button>
        <button className="btn btn-disc" onClick={proximo}>Pular este por enquanto</button>
      </>
    }>
      <div>
        <p className="sub">{pos + 1} de {fila.length} na fila desta sessão</p>
        {fila.length <= 30
          ? (
            <div style={{ display: 'flex', gap: 3, marginTop: 12 }} aria-hidden="true">
              {fila.map((n, i) => <span key={n} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= pos ? 'var(--acento)' : 'var(--inativo)' }} />)}
            </div>
          )
          : <div className="barra" style={{ marginTop: 12, height: 4 }} aria-hidden="true"><div style={{ height: 4, width: `${((pos + 1) / fila.length) * 100}%` }} /></div>}
      </div>

      <section aria-label={item.jogo.nome} className="cartao pilha" style={{ borderRadius: 20 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <h2 style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.02em' }}>{item.jogo.nome}</h2>
          <Selo s={item.status} />
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <span className="num" style={{ fontSize: 52, lineHeight: 1 }}>{item.dias}</span>
          <span className="sub">dias sem abrir{item.vence && ` · vence ${diaMes(item.vence)}`}</span>
        </div>
        <dl className="dados" style={{ fontSize: 14, gap: '6px 16px' }}>
          <dt>Última abertura</dt><dd>{dataBR(ultima(cuidados, item.jogo.nome, 'abertura'))}</dd>
          <dt>Última limpeza</dt><dd>{dataBR(ultima(cuidados, item.jogo.nome, 'limpeza'))}</dd>
          <dt>Última troca de sílica</dt><dd>{dataBR(ultima(cuidados, item.jogo.nome, 'silica'))}</dd>
        </dl>
      </section>

      <fieldset style={{ margin: 0, padding: 0, border: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <legend style={{ padding: 0, marginBottom: 10, fontWeight: 600 }}>O que você fez agora?</legend>
        {ACOES.map((a) => (
          <Marcavel key={a} ligado={acoes[a]} onClick={() => setAcoes({ ...acoes, [a]: !acoes[a] })}>{ROTULO[a]}</Marcavel>
        ))}
      </fieldset>
    </Tela>
  );
}
