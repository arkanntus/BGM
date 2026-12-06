// Fonte de dados: a planilha via Apps Script (apps-script/Code.gs).
// Sem planilha conectada, usa dados de exemplo só na memória.
import { useSyncExternalStore } from 'react';
import { anotar } from './diagnostico';
import { cicloRecente, hoje, somarDias, unir, type Cuidado, type Jogo } from './regras';

export type Estado = {
  jogos: Jogo[];
  cuidados: Cuidado[];
  intervalo: number;
  carregando: boolean;
  /** Mostrando a última leitura guardada enquanto relê a planilha. */
  atualizando?: boolean;
  erro?: string;
  /** Relatório técnico (stack, contexto, histórico) do último erro, para copiar. */
  detalhe?: string;
  exemplo: boolean;
};

const CHAVE_CONEXAO = 'bgm.conexao';
/** Versão da API do Apps Script que este app espera (VERSAO em apps-script/Code.gs). */
const VERSAO_SCRIPT = 2;
/** Guia de instalação (planilha modelo + Apps Script) para quem ainda não conectou. */
export const URL_GUIA = 'https://github.com/arkanntus/BGM#planilha-modelo-comece-por-aqui';
const SCRIPT_VELHO = 'O Apps Script publicado está desatualizado. No editor do script, cole o Code.gs novo e vá em Implantar → Gerenciar implantações → Editar → Versão: Nova versão → Implantar.';
let scriptVelho = false;
// Última leitura da planilha. Só serve para abrir rápido: toda gravação vai direto à planilha,
// e o cache só é trocado por uma leitura nova da planilha, nunca pelas mudanças otimistas da tela.
const CHAVE_CACHE = 'bgm.cache';
type Cache = { url: string } & Pick<Estado, 'jogos' | 'cuidados' | 'intervalo'>;
type Conexao = { url: string; chave: string };

export function conexao(): Conexao | undefined {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_CONEXAO) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}
export function salvarConexao(c?: Conexao) {
  try {
    if (c) localStorage.setItem(CHAVE_CONEXAO, JSON.stringify(c));
    else {
      localStorage.removeItem(CHAVE_CONEXAO);
      localStorage.removeItem(CHAVE_CACHE);
    }
  } catch { /* sem armazenamento: só nesta sessão */ }
  carregar();
}

let estado: Estado = { jogos: [], cuidados: [], intervalo: 90, carregando: true, exemplo: false };
const ouvintes = new Set<() => void>();
const definir = (parcial: Partial<Estado>) => {
  estado = { ...estado, ...parcial };
  ouvintes.forEach((f) => f());
};

export const useDados = () =>
  useSyncExternalStore((f) => (ouvintes.add(f), () => ouvintes.delete(f)), () => estado);

export async function carregar(silencioso = false) {
  const c = conexao();
  if (!c) return definir({ ...exemplo(), carregando: false, erro: undefined, exemplo: true });
  if (!silencioso) {
    let cache: Cache | undefined;
    try { cache = JSON.parse(localStorage.getItem(CHAVE_CACHE) ?? 'null') ?? undefined; } catch { /* sem cache */ }
    if (cache?.url === c.url) {
      definir({ jogos: cache.jogos, cuidados: cache.cuidados, intervalo: cache.intervalo, carregando: false, atualizando: true, erro: undefined, exemplo: false });
    } else definir({ carregando: true, erro: undefined, exemplo: false });
  }
  try {
    const d = await chamar(`${c.url}?chave=${encodeURIComponent(c.chave)}`);
    const lido = { jogos: d.jogos, cuidados: d.cuidados, intervalo: d.intervalo };
    scriptVelho = d.versao !== VERSAO_SCRIPT;
    definir({ ...lido, carregando: false, atualizando: false, detalhe: undefined, ...(scriptVelho && { erro: SCRIPT_VELHO }) });
    try { localStorage.setItem(CHAVE_CACHE, JSON.stringify({ url: c.url, ...lido })); } catch { /* sem armazenamento */ }
  } catch (e) {
    const detalhe = anotar('ler', e, { url: c.url, silencioso });
    definir({ carregando: false, atualizando: false, erro: `Não consegui ler a planilha: ${(e as Error).message}`, detalhe });
  }
}

/** fetch + JSON; erro do script (com a stack dele) vira Error; falha de rede vira Error com o status. */
async function chamar(url: string, init?: RequestInit) {
  let r: Response;
  try { r = await fetch(url, init); } catch (e) {
    throw new Error(`${(e as Error).message} (sem resposta do servidor; online=${navigator.onLine})`, { cause: e });
  }
  let d;
  try { d = await r.json(); } catch { throw new Error(`Resposta não é JSON (HTTP ${r.status}, ${r.headers.get('content-type')}). Provável página de erro/login do Google.`); }
  if (d.erro) {
    const e = Object.assign(new Error(d.erro), { doScript: true });
    if (d.stack) e.stack = `[Apps Script] ${d.stack}\n[front] ${e.stack}`;
    throw e;
  }
  return d;
}

// Grava na planilha; a tela já mostra a mudança antes da resposta.
// Depois relê a planilha em segundo plano (números de linha e o que mais mudou);
// se a gravação falhar, a releitura desfaz o que não foi salvo.
async function enviar(corpo: object) {
  const c = conexao();
  if (!c) return;
  // text/plain evita a pré-verificação de CORS, que o Apps Script não responde
  const postar = () => chamar(c.url, { method: 'POST', body: JSON.stringify({ chave: c.chave, ...corpo }) });
  try {
    try {
      await postar();
    } catch (e) {
      if ((e as { doScript?: boolean }).doScript) throw e;
      // Falha de rede/resposta: a aba pode ter ficado parada por horas. Tenta de novo uma vez;
      // se a primeira já tinha gravado, o jogo "repetido" que o script acusa é o nosso.
      anotar('enviar.tentativa1', e, corpo);
      await new Promise((ok) => setTimeout(ok, 1500));
      try { await postar(); } catch (e2) {
        if (!(e2 as Error).message.startsWith('Já existe um jogo chamado')) throw e2;
      }
    }
    await carregar(true);
  } catch (e) {
    await carregar(true);
    const detalhe = anotar('enviar', e, corpo);
    definir({ erro: `Não salvei na planilha: ${scriptVelho ? SCRIPT_VELHO : (e as Error).message}`, detalhe });
  }
}

type Edicao = { original: Cuidado; cuidado: Cuidado };

function salvarCuidados(novos: Cuidado[], edicoes: Edicao[], exclusoes: Cuidado[]) {
  let lista = estado.cuidados.filter((c) => !exclusoes.includes(c));
  lista = lista.map((c) => edicoes.find((e) => e.original === c)?.cuidado ?? c);
  let prox = Math.max(1, ...lista.map((c) => c.linha ?? 0)) + 1;
  definir({ cuidados: [...lista, ...novos.map((c) => ({ ...c, linha: prox++ }))] });
  return enviar({ acao: 'cuidados', novos, edicoes, exclusoes });
}

/** Registra cuidados; se o jogo teve um registro nos últimos dias, completa aquele ciclo em vez de criar outro. */
export function registrarCuidados(novos: Cuidado[]) {
  const edicoes: Edicao[] = [];
  const criar: Cuidado[] = [];
  for (const n of novos) {
    const recente = cicloRecente(estado.cuidados, n.jogo, n.data);
    if (recente) edicoes.push({ original: recente, cuidado: unir(recente, n) });
    else criar.push(n);
  }
  return salvarCuidados(criar, edicoes, []);
}

export const editarCuidado = (original: Cuidado, cuidado: Cuidado) => salvarCuidados([], [{ original, cuidado: { ...cuidado, linha: original.linha } }], []);
export const excluirCuidado = (original: Cuidado) => salvarCuidados([], [], [original]);

/** Cria (original indefinido) ou altera um jogo; renomear leva junto os cuidados. */
export function salvarJogo(jogo: Jogo, original?: string) {
  const outros = estado.jogos.filter((j) => j.nome !== original);
  const cuidados = original && original !== jogo.nome
    ? estado.cuidados.map((c) => (c.jogo === original ? { ...c, jogo: jogo.nome } : c))
    : estado.cuidados;
  definir({ jogos: [...outros, jogo].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), cuidados });
  return enviar({ acao: 'jogo', jogo, original });
}

export function salvarIntervalo(intervalo: number) {
  definir({ intervalo });
  return enviar({ acao: 'intervalo', intervalo });
}

// Dados de exemplo, fictícios e relativos a hoje: o site é público, então nada do acervo real aparece aqui.
function exemplo(): Pick<Estado, 'jogos' | 'cuidados' | 'intervalo'> {
  const d = (n: number) => somarDias(hoje(), -n);
  const jogos: Jogo[] = [
    { nome: 'Codenames', acompanha: true, compraData: d(1290), compraValor: 99.9, vendaData: d(240), vendaValor: 60 },
    { nome: 'Patchwork', acompanha: true, compraData: d(610), compraValor: 134.9 },
    { nome: 'Ticket to Ride', acompanha: true, compraData: d(380), compraValor: 319.9 },
    { nome: 'Wingspan', acompanha: true, compraData: d(3), compraValor: 289.9 }, // novo: ainda sem cuidados
  ];
  const sessao = (jogo: string, dias: number, silica: boolean, limpeza: boolean, obs = ''): Cuidado =>
    ({ jogo, data: d(dias), abertura: true, silica, limpeza, obs });
  const cuidados: Cuidado[] = [
    sessao('Patchwork', 290, true, true, 'Caixa com cheiro de umidade, sílica trocada.'),
    sessao('Patchwork', 200, false, false),
    sessao('Patchwork', 1, false, true), // aparece em "Recentes"
    sessao('Ticket to Ride', 165, true, false),
    sessao('Ticket to Ride', 72, false, true, 'Limpeza das cartas com pano seco.'),
  ];
  return { jogos, cuidados: cuidados.map((c, i) => ({ ...c, linha: i + 2 })), intervalo: 90 };
}
