// Telemetria local: guarda os últimos eventos/erros (com stack) para colar num relatório.
// Nada sai do navegador. App de uso privado: expor stack e contexto é intencional.
const CHAVE = 'bgm.diag';
const MAX = 30;
const aberta = Date.now();

type Evento = { quando: string; o: string; msg?: string; stack?: string; extra?: unknown };

function ler(): Evento[] {
  try { return JSON.parse(localStorage.getItem(CHAVE) ?? '[]'); } catch { return []; }
}

/** Anota um evento; devolve o texto do relatório se for um erro. */
export function anotar(o: string, erro?: unknown, extra?: unknown): string | undefined {
  const e = erro instanceof Error ? erro : erro === undefined ? undefined : new Error(String(erro));
  const ev: Evento = { quando: new Date().toISOString(), o, msg: e?.message, stack: e?.stack, extra };
  try { localStorage.setItem(CHAVE, JSON.stringify([...ler(), ev].slice(-MAX))); } catch { /* sem armazenamento */ }
  return e && relatorio(ev);
}

/** Contexto + o último evento + histórico recente, pronto para copiar. */
export function relatorio(ultimo?: Evento): string {
  const ctx = {
    online: navigator.onLine,
    abertaHaMin: Math.round((Date.now() - aberta) / 60000),
    pagina: location.hash || location.pathname,
    navegador: navigator.userAgent,
  };
  return JSON.stringify({ ctx, ultimo, historico: ler() }, null, 2);
}

addEventListener('error', (ev) => anotar('janela.error', ev.error ?? ev.message));
addEventListener('unhandledrejection', (ev) => anotar('promessa.rejeitada', ev.reason));
