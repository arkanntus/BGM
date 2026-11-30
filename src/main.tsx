import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './tema.css';
import { carregar, useDados } from './dados';
import { useRota } from './ui';
import Rodizio from './telas/Rodizio';
import JogoDaVez from './telas/JogoDaVez';
import Registrar from './telas/Registrar';
import RegistrarLote from './telas/RegistrarLote';
import Jogo from './telas/Jogo';
import EditarJogo from './telas/EditarJogo';
import Acervo from './telas/Acervo';
import Gastos from './telas/Gastos';
import Conectar from './telas/Conectar';

function App() {
  const [tela, arg] = useRota();
  const { carregando, atualizando, erro, cuidados } = useDados();
  const conteudo = (() => {
    switch (tela) {
      case 'sessao': return <JogoDaVez />;
      case 'registrar': return <Registrar inicial={arg} />;
      case 'cuidado': {
        const c = cuidados.find((x) => String(x.linha) === arg);
        return c ? <Registrar key={arg} editar={c} /> : <Jogo />;
      }
      case 'lote': return <RegistrarLote />;
      case 'jogo': return <Jogo nome={arg} />;
      case 'editar': return <EditarJogo nome={arg} />;
      case 'novo': return <EditarJogo />;
      case 'acervo': return <Acervo />;
      case 'gastos': return <Gastos />;
      case 'conectar': return <Conectar />;
      default: return <Rodizio />;
    }
  })();
  return (
    <>
      {erro && <div role="alert" className="aviso">{erro} <button className="btn-disc" onClick={() => carregar()}>Tentar de novo</button></div>}
      {atualizando && <p className="apoio atualizando" role="status">Atualizando com a planilha…</p>}
      {carregando ? <p className="sub" style={{ padding: 32, textAlign: 'center' }}>Lendo a planilha…</p> : conteudo}
    </>
  );
}

carregar();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
