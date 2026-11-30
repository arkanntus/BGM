// 2C Detalhe do jogo e histórico.
import { useDados } from '../dados';
import { ACOES, NOME_ACAO, dataBR, diasEntre, hoje, noRodizio, rodizio, reais, vendido } from '../regras';
import { Barra, ICONE_ACAO, Icone, Selo, Tela, link, voltar, type NomeIcone } from '../ui';

type Evento = { chave: string; titulo: string; data: string; obs?: string; icone: NomeIcone; neutro?: boolean; href?: string };

export default function Jogo({ nome = '' }: { nome?: string }) {
  const { jogos, cuidados, intervalo } = useDados();
  const h = hoje();
  const jogo = jogos.find((j) => j.nome === nome);
  if (!jogo) {
    return <Tela titulo="Jogo" onVoltar={() => voltar('acervo')}><p className="sub">Jogo não encontrado.</p></Tela>;
  }
  const item = rodizio([jogo], cuidados, intervalo, h)[0];

  const eventos: Evento[] = cuidados
    .filter((c) => c.jogo === jogo.nome)
    .map((c, i) => {
      const feitas = ACOES.filter((a) => c[a]);
      return { chave: `c${i}`, titulo: feitas.map((a) => NOME_ACAO[a]).join(' · ') || 'Anotação', data: c.data, obs: c.obs, icone: ICONE_ACAO[feitas[0] ?? 'abertura'], href: c.linha ? link('cuidado', String(c.linha)) : undefined };
    });
  if (jogo.compraData) eventos.push({ chave: 'compra', titulo: `Compra${jogo.compraValor ? ` · R$ ${reais(jogo.compraValor)}` : ''}`, data: jogo.compraData, icone: 'compra', neutro: true, href: link('editar', jogo.nome) });
  if (jogo.vendaData) eventos.push({ chave: 'venda', titulo: `Venda${jogo.vendaValor ? ` · R$ ${reais(jogo.vendaValor)}` : ''}`, data: jogo.vendaData, icone: 'compra', neutro: true, href: link('editar', jogo.nome) });
  eventos.sort((a, b) => b.data.localeCompare(a.data));

  return (
    <Tela titulo="" onVoltar={() => voltar('acervo')}>
      <div className="pilha" style={{ gap: 10 }}>
        <h1 style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.1 }}>{jogo.nome}</h1>
        <div className="linha-flex">
          {item && <Selo s={item.status} />}
          <span className="status neutro">{vendido(jogo) ? 'Vendido' : noRodizio(jogo) ? 'No rodízio' : 'Fora do rodízio'}</span>
        </div>
      </div>

      {item && (
        <section aria-label="Estado atual" className="cartao pilha" style={{ borderRadius: 18, gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <span className="num" style={{ fontSize: 48, lineHeight: 1 }}>{item.dias}</span>
            <span className="sub">{item.ref ? 'dias desde a última abertura' : 'dias (ainda sem abertura)'}</span>
          </div>
          <div>
            <Barra s={item.status} pct={(item.dias / intervalo) * 100} />
            {item.vence && (
              <div className="apoio" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                <span>Próximo cuidado em {dataBR(item.vence)}</span>
                <span>{item.dias >= intervalo ? `atrasado ${item.dias - intervalo}` : `faltam ${diasEntre(h, item.vence)}`}</span>
              </div>
            )}
          </div>
          <a className="btn btn-grande" href={link('registrar', jogo.nome)}>Registrar cuidado agora</a>
        </section>
      )}

      <section aria-labelledby="hist" className="pilha" style={{ gap: 12 }}>
        <h2 id="hist">Histórico</h2>
        <ol className="lista" style={{ display: 'flex', flexDirection: 'column' }}>
          {eventos.map((e, i) => (
            <li key={e.chave} style={{ display: 'flex', gap: 14 }}>
              <div style={{ flex: 'none', width: 36, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ width: 36, height: 36, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--acento-texto)', background: e.neutro ? 'var(--neutro)' : 'var(--acento-suave)' }}>
                  <Icone n={e.icone} />
                </span>
                <span style={{ flex: 1, width: 2, minHeight: 14, background: i < eventos.length - 1 ? 'var(--inativo)' : 'transparent' }} />
              </div>
              <div style={{ flex: 1, minWidth: 0, padding: '4px 0 18px' }}>
                {e.href
                  ? <a href={e.href} className="evento" aria-label={`Editar: ${e.titulo}, ${dataBR(e.data)}`}>{e.titulo}<Icone n="editar" t={16} /></a>
                  : <div style={{ fontWeight: 600 }}>{e.titulo}</div>}
                <div className="apoio">{dataBR(e.data)}</div>
                {e.obs && <p style={{ marginTop: 4, fontSize: 14 }}>{e.obs}</p>}
              </div>
            </li>
          ))}
          {eventos.length === 0 && <li className="sub">Nenhum registro ainda.</li>}
        </ol>
      </section>

      <section aria-labelledby="cv" className="cartao pilha" style={{ borderRadius: 18, gap: 12 }}>
        <h2 id="cv">Compra e venda</h2>
        <dl className="dados">
          <dt>Comprado em</dt><dd>{dataBR(jogo.compraData)}</dd>
          <dt>Valor pago</dt><dd>{jogo.compraValor ? `R$ ${reais(jogo.compraValor)}` : '–'}</dd>
          <dt>Venda</dt>
          <dd style={vendido(jogo) ? undefined : { color: 'var(--tinta-2)' }}>
            {vendido(jogo) ? `${dataBR(jogo.vendaData)}${jogo.vendaValor ? ` · R$ ${reais(jogo.vendaValor)}` : ''}` : 'Ainda tenho'}
          </dd>
        </dl>
        <a className="btn btn-sec" href={link('editar', jogo.nome)}>Editar compra e venda</a>
      </section>
    </Tela>
  );
}
