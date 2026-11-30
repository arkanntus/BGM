// 2D Editar jogo (compra e venda). Sem nome: cadastra um jogo novo.
import { useState } from 'react';
import { salvarJogo, useDados } from '../dados';
import { lerValor, reais } from '../regras';
import { Interruptor, Tela, trocar, voltar } from '../ui';

const txt = (n?: number) => (n ? reais(n) : '');

export default function EditarJogo({ nome }: { nome?: string }) {
  const { jogos, intervalo } = useDados();
  const atual = jogos.find((j) => j.nome === nome);
  const [f, setF] = useState({
    nome: atual?.nome ?? '',
    compraData: atual?.compraData ?? '',
    compraValor: txt(atual?.compraValor),
    vendeu: !!atual?.vendaData,
    vendaData: atual?.vendaData ?? '',
    vendaValor: txt(atual?.vendaValor),
    acompanha: atual?.acompanha ?? true,
  });
  const muda = (campo: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [campo]: e.target.value });

  const n = f.nome.trim();
  const repetido = n.toLowerCase() !== (atual?.nome ?? '').toLowerCase() && jogos.some((j) => j.nome.toLowerCase() === n.toLowerCase());
  const pode = !!n && !repetido && (!f.vendeu || !!f.vendaData);

  const salvar = () => {
    salvarJogo({
      nome: n,
      acompanha: f.acompanha,
      compraData: f.compraData || undefined,
      compraValor: lerValor(f.compraValor),
      vendaData: f.vendeu ? f.vendaData : undefined,
      vendaValor: f.vendeu ? lerValor(f.vendaValor) : undefined,
    }, atual?.nome);
    trocar('jogo', n);
  };

  return (
    <Tela titulo={atual ? 'Editar jogo' : 'Novo jogo'} fechar onVoltar={() => voltar('acervo')}
      rodape={<button className="btn btn-grande" disabled={!pode} onClick={salvar}>Salvar</button>}>
      <div className="campo">
        <label htmlFor="nome">Nome</label>
        <input id="nome" value={f.nome} onChange={muda('nome')} aria-describedby="nome-erro" />
        {repetido && <p id="nome-erro" className="apoio" style={{ color: 'var(--vencido-texto)' }}>Já existe um jogo com esse nome.</p>}
      </div>

      <section aria-labelledby="compra" className="cartao pilha" style={{ borderRadius: 18, padding: '18px 16px' }}>
        <h2 id="compra" style={{ fontSize: 18 }}>Compra</h2>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="campo campo-p">
            <label htmlFor="dc">Data</label>
            <input id="dc" type="date" value={f.compraData} onChange={muda('compraData')} />
          </div>
          <div className="campo campo-p">
            <label htmlFor="vc">Valor pago</label>
            <div className="moeda"><span>R$</span><input id="vc" inputMode="decimal" placeholder="0,00" value={f.compraValor} onChange={muda('compraValor')} /></div>
          </div>
        </div>
      </section>

      <section aria-labelledby="venda" className="cartao pilha" style={{ borderRadius: 18, padding: '18px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 id="venda" style={{ fontSize: 18 }}>Venda</h2>
            <p className="apoio">Opcional. Só preencha se vendeu.</p>
          </div>
          <Interruptor ligado={f.vendeu} rotulo="Vendi este jogo" onClick={() => setF({ ...f, vendeu: !f.vendeu })} />
        </div>
        {f.vendeu && (
          <>
            <div style={{ display: 'flex', gap: 12 }}>
              <div className="campo campo-p">
                <label htmlFor="dv">Data</label>
                <input id="dv" type="date" value={f.vendaData} onChange={muda('vendaData')} />
              </div>
              <div className="campo campo-p">
                <label htmlFor="vv">Valor recebido</label>
                <div className="moeda"><span>R$</span><input id="vv" inputMode="decimal" placeholder="0,00" value={f.vendaValor} onChange={muda('vendaValor')} /></div>
              </div>
            </div>
            <p className="apoio">Ao salvar, o jogo sai do rodízio e a venda entra nos gráficos de gastos.</p>
          </>
        )}
      </section>

      <section className="cartao" style={{ borderRadius: 18, padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 600 }}>Acompanhar no rodízio</div>
          <p className="apoio">Entra na fila de abertura a cada {intervalo} dias.</p>
        </div>
        <Interruptor ligado={f.acompanha} rotulo="Acompanhar no rodízio" onClick={() => setF({ ...f, acompanha: !f.acompanha })} />
      </section>
    </Tela>
  );
}
