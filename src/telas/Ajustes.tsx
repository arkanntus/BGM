// Ajustes: intervalo entre aberturas e conexão com a planilha.
import { useEffect, useState } from 'react';
import { conexao, salvarIntervalo, useDados } from '../dados';
import { Tela, link, voltar } from '../ui';

export default function Ajustes() {
  const { intervalo, exemplo } = useDados();
  const [valor, setValor] = useState(intervalo);
  // grava 0,6 s depois de parar de arrastar, para não mandar um pedido por passo
  useEffect(() => {
    if (valor === intervalo) return;
    const t = setTimeout(() => salvarIntervalo(valor), 600);
    return () => clearTimeout(t);
  }, [valor, intervalo]);
  const c = conexao();

  return (
    <Tela titulo="Ajustes" onVoltar={() => voltar()}>
      <section className="cartao">
        <label htmlFor="janela" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
          <span>Intervalo entre aberturas</span><span>{valor} dias</span>
        </label>
        <input id="janela" type="range" min={30} max={180} step={5} value={valor} onChange={(e) => setValor(+e.target.value)}
          style={{ width: '100%', margin: '14px 0 6px', accentColor: 'var(--acento)' }} />
        <div className="apoio" style={{ display: 'flex', justifyContent: 'space-between' }}><span>30</span><span>180</span></div>
        <p className="apoio" style={{ marginTop: 10 }}>Muda o vencimento de todos os jogos de uma vez.</p>
      </section>

      <section className="cartao pilha" style={{ gap: 10 }}>
        <h2 style={{ fontSize: 18 }}>Planilha</h2>
        <p className="sub">{exemplo || !c ? 'Usando dados de exemplo, só neste navegador.' : 'Conectada ao Google Planilhas.'}</p>
        <a className="btn btn-sec" href={link('conectar')}>{exemplo || !c ? 'Conectar a planilha' : 'Configurar conexão'}</a>
      </section>
    </Tela>
  );
}
