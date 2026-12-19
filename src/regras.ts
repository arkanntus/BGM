// Regras do negócio. Datas sempre em ISO local 'AAAA-MM-DD'.

export type Jogo = {
  nome: string;
  acompanha: boolean;
  compraData?: string;
  compraValor?: number;
  vendaData?: string;
  vendaValor?: number;
};

export type Acao = 'abertura' | 'silica' | 'limpeza';
export const ACOES: Acao[] = ['abertura', 'silica', 'limpeza'];
export const NOME_ACAO: Record<Acao, string> = { abertura: 'Abertura', silica: 'Troca de sílica', limpeza: 'Tratamento' };

/** Uma sessão de cuidado: uma linha da aba Cuidados (linha = número da linha na planilha). */
export type Cuidado = { jogo: string; data: string } & Record<Acao, boolean> & { obs: string; linha?: number };

/**
 * Um ciclo de cuidado pode levar alguns dias (limpeza num dia, abertura e sílica no seguinte).
 * Registros do mesmo jogo com até JANELA_CICLO dias de diferença viram uma sessão só, na data mais recente.
 */
export const JANELA_CICLO = 3;
export function cicloRecente(cuidados: Cuidado[], jogo: string, data: string): Cuidado | undefined {
  return cuidados.find((c) => c.jogo === jogo && c.linha !== undefined && Math.abs(diasEntre(c.data, data)) <= JANELA_CICLO);
}
export function unir(a: Cuidado, b: Cuidado): Cuidado {
  const obs = [...new Set([a.obs, b.obs].map((o) => o.trim()).filter(Boolean))].join('; ');
  return { ...a, data: a.data > b.data ? a.data : b.data, abertura: a.abertura || b.abertura, silica: a.silica || b.silica, limpeza: a.limpeza || b.limpeza, obs };
}

export type Status = 'emdia' | 'breve' | 'vencido';
export const NOME_STATUS: Record<Status, string> = { emdia: 'Em dia', breve: 'Em breve', vencido: 'Vencido' };

const DIA = 86_400_000;
const utc = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function hoje(agora = new Date()): string {
  return iso(Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate()));
}
export const diasEntre = (de: string, ate: string) => Math.round((utc(ate) - utc(de)) / DIA);
export const somarDias = (d: string, n: number) => iso(utc(d) + n * DIA);

export const vendido = (j: Jogo) => !!j.vendaData;
export const noRodizio = (j: Jogo) => j.acompanha && !vendido(j);

/** Data mais recente em que a ação foi feita no jogo. */
export function ultima(cuidados: Cuidado[], jogo: string, acao: Acao): string | undefined {
  let max: string | undefined;
  for (const c of cuidados) if (c.jogo === jogo && c[acao] && (!max || c.data > max)) max = c.data;
  return max;
}

/** Referência do rodízio: última abertura; sem abertura, a data de compra. */
export const referencia = (j: Jogo, cuidados: Cuidado[]) => ultima(cuidados, j.nome, 'abertura') ?? j.compraData;

/** Em breve a partir de 2/3 do intervalo (60 de 90 dias); vencido ao atingir o intervalo. */
export function status(dias: number, intervalo: number): Status {
  if (dias >= intervalo) return 'vencido';
  return dias >= (intervalo * 2) / 3 ? 'breve' : 'emdia';
}

/** Faixa de cor da estante, 0 a 3, em terços do intervalo (0–29, 30–59, 60–89, 90+). */
export const faixa = (dias: number, intervalo: number) => Math.min(3, Math.floor((dias * 3) / intervalo));

/** novo: ainda sem nenhum cuidado (recém-comprado); o primeiro registro é a chegada em casa. */
export type ItemRodizio = { jogo: Jogo; ref?: string; dias: number; vence?: string; status: Status; novo: boolean };

/** Jogos do rodízio, do mais antigo para o mais recente (a tela separa os novos). Sem data nenhuma conta como vencido. */
export function rodizio(jogos: Jogo[], cuidados: Cuidado[], intervalo: number, dataHoje: string): ItemRodizio[] {
  return jogos
    .filter(noRodizio)
    .map((jogo) => {
      const ref = referencia(jogo, cuidados);
      const dias = ref ? diasEntre(ref, dataHoje) : intervalo;
      return { jogo, ref, dias, vence: ref && somarDias(ref, intervalo), status: status(dias, intervalo), novo: !cuidados.some((c) => c.jogo === jogo.nome) };
    })
    .sort((a, b) => b.dias - a.dias || a.jogo.nome.localeCompare(b.jogo.nome, 'pt-BR'));
}

/** Último cuidado do jogo (data mais recente do histórico); registros do mesmo dia somam as ações. */
export function ultimoCuidado(cuidados: Cuidado[], jogo: string): Cuidado | undefined {
  const dele = cuidados.filter((c) => c.jogo === jogo);
  if (dele.length === 0) return undefined;
  const data = dele.reduce((m, c) => (c.data > m ? c.data : m), dele[0].data);
  return dele.filter((c) => c.data === data).reduce(unir);
}

/** Último cuidado de cada jogo nos últimos JANELA_CICLO dias (inclui hoje), do mais recente ao mais antigo. */
export function recentes(cuidados: Cuidado[], dataHoje: string): Map<string, Cuidado> {
  const m = new Map<string, Cuidado>();
  for (const c of cuidados) {
    const d = diasEntre(c.data, dataHoje);
    const atual = m.get(c.jogo);
    if (d >= 0 && d <= JANELA_CICLO && (!atual || c.data > atual.data)) m.set(c.jogo, c);
  }
  return new Map([...m].sort((a, b) => b[1].data.localeCompare(a[1].data)));
}
export const quando = (d: string, dataHoje: string) => {
  const n = diasEntre(d, dataHoje);
  return n === 0 ? 'Hoje' : n === 1 ? 'Ontem' : `Há ${n} dias`;
};

export type Mensal = { compras: number[]; vendas: number[] };

/** Compras e vendas por mês, por ano. */
export function gastos(jogos: Jogo[], anos: number[]): Record<number, Mensal> {
  const r: Record<number, Mensal> = {};
  for (const a of anos) r[a] = { compras: Array(12).fill(0), vendas: Array(12).fill(0) };
  const soma = (data: string | undefined, valor: number | undefined, campo: keyof Mensal) => {
    if (!data || !valor) return;
    const m = r[+data.slice(0, 4)];
    if (m) m[campo][+data.slice(5, 7) - 1] += valor;
  };
  for (const j of jogos) {
    soma(j.compraData, j.compraValor, 'compras');
    soma(j.vendaData, j.vendaValor, 'vendas');
  }
  return r;
}

export const ultimosAnos = (dataHoje: string, n = 5) =>
  Array.from({ length: n }, (_, i) => +dataHoje.slice(0, 4) - n + 1 + i);

// Formatação pt-BR
export const dataBR = (d?: string) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : 'sem registro');
export const diaMes = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
export const reais = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** '1.234,56' ou '98.81' → número; vazio → undefined. */
export function lerValor(txt: string): number | undefined {
  const t = txt.trim();
  if (!t) return undefined;
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) ? n : undefined;
}
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const MESES_CURTOS = MESES.map((m) => m.slice(0, 3));
