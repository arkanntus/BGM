// 2A Registrar cuidado em um jogo.
import { useState } from 'react';
import { registrarCuidados, useDados } from '../dados';
import { ACOES, NOME_ACAO, dataBR, diasEntre, hoje, somarDias, ultima, vendido, type Acao } from '../regras';
import { ICONE_ACAO, Icone, Marcavel, Tela, ir, voltar } from '../ui';

export default function Registrar({ inicial = '' }: { inicial?: string }) {
  const { jogos, cuidados, intervalo } = useDados();
  const h = hoje();
  const [nome, setNome] = useState(inicial);
  const [quando, setQuando] = useState<'hoje' | 'ontem' | 'outra'>('hoje');
  const [outra, setOutra] = useState(h);
  const [acoes, setAcoes] = useState<Record<Acao, boolean>>({ abertura: true, silica: false, limpeza: false });
  const [obs, setObs] = useState('');

  const jogo = jogos.find((j) => j.nome.toLowerCase() === nome.trim().toLowerCase());
  const data = quando === 'hoje' ? h : quando === 'ontem' ? somarDias(h, -1) : outra;
  const ultAbertura = jogo && ultima(cuidados, jogo.nome, 'abertura');
  const pode = !!jogo && !!data && ACOES.some((a) => acoes[a]);

  const salvar = () => {
    if (!jogo) return;
    registrarCuidados([{ jogo: jogo.nome, data, ...acoes, obs: obs.trim() }]);
    ir('jogo', jogo.nome);
  };

  return (
    <Tela titulo="Registrar cuidado" fechar onVoltar={() => voltar()} rodape={
      <>
        <button className="btn btn-grande" disabled={!pode} onClick={salvar}>Salvar registro</button>
        {jogo && acoes.abertura && <p className="apoio" style={{ textAlign: 'center' }}>Próximo vencimento: {dataBR(somarDias(data, intervalo))}</p>}
      </>
    }>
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

      <div className="campo">
        <span id="quando" className="rotulo">Quando</span>
        <div role="group" aria-labelledby="quando" style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="opcao" aria-pressed={quando === 'hoje'} onClick={() => setQuando('hoje')}>Hoje · {dataBR(h).slice(0, 5)}</button>
          <button type="button" className="opcao" aria-pressed={quando === 'ontem'} onClick={() => setQuando('ontem')}>Ontem</button>
          <button type="button" className="opcao" aria-pressed={quando === 'outra'} onClick={() => setQuando('outra')}>Outra data</button>
        </div>
        {quando === 'outra' && <input type="date" aria-label="Data" value={outra} max={h} onChange={(e) => setOutra(e.target.value)} className="entrada" />}
      </div>

      <fieldset style={{ margin: 0, padding: 0, border: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <legend style={{ padding: 0, marginBottom: 8, fontWeight: 600 }}>O que foi feito</legend>
        {ACOES.map((a) => (
          <Marcavel key={a} ligado={acoes[a]} icone={ICONE_ACAO[a]} onClick={() => setAcoes({ ...acoes, [a]: !acoes[a] })}
            apoio={jogo ? `Última: ${dataBR(ultima(cuidados, jogo.nome, a))}` : undefined}>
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
