// 2C Detalhe do jogo e histórico.
import { useDados } from '../dados';
import { ACOES, NOME_ACAO, dataBR, type Acao, diasEntre, hoje, noRodizio, rodizio, reais, vendido } from '../regras';
import { Barra, ICONE_ACAO, Icone, Selo, Tela, link, voltar } from '../ui';

type Evento = { chave: string; data: string; feitas?: Acao[]; texto?: string; obs?: string; href?: string };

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
    .map((c, i) => ({ chave: `c${i}`, data: c.data, feitas: ACOES.filter((a) => c[a]), obs: c.obs, href: c.linha ? link('cuidado', String(c.linha)) : undefined }));
  const valor = (v?: number) => (v ? ` · R$ ${reais(v)}` : '');
  if (jogo.compraData) eventos.push({ chave: 'compra', data: jogo.compraData, texto: `Compra${valor(jogo.compraValor)}`, href: link('editar', jogo.nome) });
  if (jogo.vendaData) eventos.push({ chave: 'venda', data: jogo.vendaData, texto: `Venda${valor(jogo.vendaValor)}`, href: link('editar', jogo.nome) });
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
        <p className="apoio legenda">
          {ACOES.map((a) => <span key={a}><Icone n={ICONE_ACAO[a]} t={16} /> {NOME_ACAO[a]}</span>)}
        </p>
        <ol className="lista historico">
          {eventos.map((e) => {
            const descricao = e.texto ?? (e.feitas!.map((a) => NOME_ACAO[a]).join(', ') || 'Anotação');
            const conteudo = (
              <>
                <span className="hist-data">{dataBR(e.data)}</span>
                {e.feitas
                  ? <span className="hist-acoes" aria-hidden="true">
                      {ACOES.map((a) => <span key={a} className={`hist-acao${e.feitas!.includes(a) ? ' feita' : ''}`}><Icone n={ICONE_ACAO[a]} t={16} /></span>)}
                    </span>
                  : <span className="hist-texto">{e.texto}</span>}
                {e.obs && <span className="hist-obs">{e.obs}</span>}
              </>
            );
            return (
              <li key={e.chave}>
                {e.href
                  ? <a href={e.href} className="hist-linha" aria-label={`Editar ${dataBR(e.data)}: ${descricao}${e.obs ? `. ${e.obs}` : ''}`}>{conteudo}</a>
                  : <div className="hist-linha">{conteudo}</div>}
              </li>
            );
          })}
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
