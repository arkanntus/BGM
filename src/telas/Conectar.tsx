// Conexão com a planilha: endereço do Apps Script e chave, guardados só neste navegador.
import { useState } from 'react';
import { conexao, salvarConexao, URL_GUIA } from '../dados';
import { Tela, trocar, voltar } from '../ui';

export default function Conectar() {
  const atual = conexao();
  const [url, setUrl] = useState(atual?.url ?? '');
  const [chave, setChave] = useState(atual?.chave ?? '');
  const valido = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url.trim()) && !!chave.trim();

  return (
    <Tela titulo="Conectar planilha" fechar onVoltar={() => voltar()} rodape={
      <>
        <button className="btn btn-grande" disabled={!valido} onClick={() => { salvarConexao({ url: url.trim(), chave: chave.trim() }); trocar(); }}>Conectar</button>
        {atual && <button className="btn btn-disc" onClick={() => { salvarConexao(undefined); trocar(); }}>Desconectar e usar dados de exemplo</button>}
      </>
    }>
      <p className="sub">Cole o endereço do app da web do Apps Script (termina em <code>/exec</code>) e a chave definida em CHAVE nas propriedades do script. Os dois ficam guardados só neste navegador.</p>
      {!atual && (
        <p className="sub">Ainda não tem a planilha e o script? <a href={URL_GUIA} target="_blank" rel="noopener noreferrer">Veja como instalar no GitHub</a>.</p>
      )}
      <div className="campo">
        <label htmlFor="url">Endereço do Apps Script</label>
        <input id="url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" />
      </div>
      <div className="campo">
        <label htmlFor="chave">Chave</label>
        <input id="chave" type="password" autoComplete="off" value={chave} onChange={(e) => setChave(e.target.value)} />
      </div>
    </Tela>
  );
}
