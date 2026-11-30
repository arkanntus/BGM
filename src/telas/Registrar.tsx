// 2A Registrar cuidado em um jogo. Com `editar`, altera ou exclui um registro do histórico.
import { useState } from 'react';
import { editarCuidado, excluirCuidado, registrarCuidados, useDados } from '../dados';
import { ACOES, NOME_ACAO, cicloRecente, dataBR, diasEntre, hoje, somarDias, ultima, vendido, type Acao, type Cuidado } from '../regras';
import { ICONE_ACAO, Icone, Marcavel, Tela, trocar, voltar } from '../ui';

export default function Registrar({ inicial = '', editar }: { inicial?: string; editar?: Cuidado }) {
  const { jogos, cuidados, intervalo } = useDados();
  const h = hoje();
  const [nome, setNome] = useState(editar?.jogo ?? inicial);
  const [quando, setQuando] = useState<'hoje' | 'ontem' | 'outra'>(editar ? 'outra' : 'hoje');
  const [outra, setOutra] = useState(editar?.data ?? h);
  const [acoes, setAcoes] = useState<Record<Acao, boolean>>(
    editar ? { abertura: editar.abertura, silica: editar.silica, limpeza: editar.limpeza } : { abertura: true, silica: false, limpeza: false });
  const [obs, setObs] = useState(editar?.obs ?? '');

  const jogo = jogos.find((j) => j.nome.toLowerCase() === nome.trim().toLowerCase());
  const data = quando === 'hoje' ? h : quando === 'ontem' ? somarDias(h, -1) : outra;
  const ultAbertura = jogo && ultima(cuidados, jogo.nome, 'abertura');
  const recente = !editar && jogo && data ? cicloRecente(cuidados, jogo.nome, data) : undefined;
  const pode = !!jogo && !!data && (ACOES.some((a) => acoes[a]) || (!!editar && !!obs.trim()));

  const salvar = () => {
    if (!jogo) return;
    const c = { jogo: jogo.nome, data, ...acoes, obs: obs.trim() };
    if (editar) editarCuidado(editar, c);
    else registrarCuidados([c]);
    trocar('jogo', jogo.nome);
  };
  const excluir = () => {
    if (!editar || !confirm(`Excluir o registro de ${dataBR(editar.data)} de ${editar.jogo}?`)) return;
    excluirCuidado(editar);
    trocar('jogo', editar.jogo);
  };

  return (
    <Tela titulo={editar ? 'Editar registro' : 'Registrar cuidado'} fechar onVoltar={() => voltar()} rodape={
      <>
        <button className="btn btn-grande" disabled={!pode} onClick={salvar}>{editar ? 'Salvar alterações' : 'Salvar registro'}</button>
        {editar && <button className="btn btn-disc" style={{ color: 'var(--vencido-texto)' }} onClick={excluir}>Excluir registro</button>}
        {!editar && jogo && acoes.abertura && <p className="apoio" style={{ textAlign: 'center' }}>Próximo vencimento: {dataBR(somarDias(data, intervalo))}</p>}
      </>
    }>
      {editar
        ? <h2 style={{ fontSize: 26 }}>{editar.jogo}</h2>
        : (
          <div className="campo">
            <label htmlFor="jogo">Jogo</label>
            <div className="moeda">
              <span><Icone n="busca" /></span>
              <input id="jogo" list="jogos" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="off" placeholder="Digite o nome" />
            </div>
            <datalist id="jogos">{jogos.filter((j) => !vendido(j)).map((j) => <option key={j.nome} value={j.nome} />)}</datalist>
            <p className="apoio">
              {jogo
                ? ultAbertura ? `${diasEntre(ultAbertura, h)} dias desde a última abertura (${dataBR(ultAbertura)}).` : 'Ainda sem abertura registrada.'
                : nome && 'Nenhum jogo com esse nome no acervo.'}
            </p>
          </div>
        )}

      <div className="campo">
        <span id="quando" className="rotulo">Quando</span>
        <div role="group" aria-labelledby="quando" style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="opcao" aria-pressed={quando === 'hoje'} onClick={() => setQuando('hoje')}>Hoje · {dataBR(h).slice(0, 5)}</button>
          <button type="button" className="opcao" aria-pressed={quando === 'ontem'} onClick={() => setQuando('ontem')}>Ontem</button>
          <button type="button" className="opcao" aria-pressed={quando === 'outra'} onClick={() => setQuando('outra')}>Outra data</button>
        </div>
        {quando === 'outra' && <input type="date" aria-label="Data" value={outra} max={h} onChange={(e) => setOutra(e.target.value)} className="entrada" />}
        {recente && (
          <p className="apoio">
            Este jogo tem um registro em {dataBR(recente.data)}. Como é o mesmo ciclo, o cuidado entra nesse registro,
            com a data {dataBR(recente.data > data ? recente.data : data)}.
          </p>
        )}
      </div>

      <fieldset style={{ margin: 0, padding: 0, border: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <legend style={{ padding: 0, marginBottom: 8, fontWeight: 600 }}>O que foi feito</legend>
        {ACOES.map((a) => (
          <Marcavel key={a} ligado={acoes[a]} icone={ICONE_ACAO[a]} onClick={() => setAcoes({ ...acoes, [a]: !acoes[a] })}
            apoio={jogo && !editar ? `Última: ${dataBR(ultima(cuidados, jogo.nome, a))}` : undefined}>
            {NOME_ACAO[a]}
          </Marcavel>
        ))}
      </fieldset>

      <div className="campo">
        <label htmlFor="obs">Observação <span style={{ fontWeight: 400, color: 'var(--tinta-2)' }}>(opcional)</span></label>
        <textarea id="obs" rows={3} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: mofo nos tiles, tratado com sanol…" />
      </div>
    </Tela>
  );
}
