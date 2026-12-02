/**
 * BGM · API da planilha (Google Apps Script, publicado como "App da Web").
 *
 * Abas:
 *   Rotação   → Jogo | Acompanha | Compra | Valor | Tenho | Venda | Valor |
 *               Abertura | Tempo | Troca sílica | Tempo | Limpeza | Tempo | Histórico   (cabeçalho na linha 1)
 *               Abertura, Troca sílica, Limpeza e Histórico são fórmulas sobre a aba Cuidados.
 *   Cuidados  → Jogo | Data | Abertura | Sílica | Limpeza | Observação   (uma linha por sessão)
 *   Config    → B1 = intervalo entre aberturas, em dias
 *
 * Instalação: veja apps-script/README.md.
 */

const ABA_JOGOS = 'Rotação';
const ABA_CUIDADOS = 'Cuidados';
const ABA_CONFIG = 'Config';
// Suba quando a API mudar; o app compara com VERSAO_SCRIPT (src/dados.ts) e avisa se a implantação ficou velha.
const VERSAO = 2;
const C = { jogo: 1, acompanha: 2, compra: 3, valorCompra: 4, tenho: 5, venda: 6, valorVenda: 7, abertura: 8, historico: 14 };

// ---------- API ----------

function doGet(e) {
  return responder(() => {
    autorizar(e.parameter.chave);
    return { versao: VERSAO, jogos: lerJogos(), cuidados: lerCuidados(), intervalo: lerIntervalo() };
  });
}

function doPost(e) {
  return responder(() => {
    const corpo = JSON.parse(e.postData.contents);
    autorizar(corpo.chave);
    const trava = LockService.getScriptLock();
    trava.waitLock(15000);
    try {
      if (corpo.acao === 'cuidados') salvarCuidados(corpo.novos || [], corpo.edicoes || [], corpo.exclusoes || []);
      else if (corpo.acao === 'jogo') salvarJogo(corpo.jogo, corpo.original);
      else if (corpo.acao === 'intervalo') aba(ABA_CONFIG).getRange('B1').setValue(Number(corpo.intervalo));
      else throw new Error('Ação desconhecida: ' + corpo.acao);
      return { ok: true };
    } finally {
      trava.releaseLock();
    }
  });
}

function responder(f) {
  let r;
  try { r = f(); } catch (err) { r = { erro: String(err && err.message || err), stack: String(err && err.stack || '') }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function autorizar(chave) {
  const certa = PropertiesService.getScriptProperties().getProperty('CHAVE');
  if (!certa) throw new Error('Defina a propriedade CHAVE no Apps Script.');
  if (chave !== certa) throw new Error('Chave inválida.');
}

// ---------- Leitura ----------

function lerJogos() {
  return linhasJogos().map(({ v }) => ({
    nome: String(v[C.jogo - 1]).trim(),
    acompanha: v[C.acompanha - 1] === true,
    compraData: iso(v[C.compra - 1]),
    compraValor: numero(v[C.valorCompra - 1]),
    vendaData: iso(v[C.venda - 1]),
    vendaValor: numero(v[C.valorVenda - 1]),
  }));
}

function lerCuidados() {
  const s = aba(ABA_CUIDADOS);
  if (s.getLastRow() < 2) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, 6).getValues()
    .map((r, i) => ({ r, linha: i + 2 }))
    .filter(({ r }) => r[0] && iso(r[1]))
    .map(({ r, linha }) => ({ jogo: String(r[0]).trim(), data: iso(r[1]), abertura: r[2] === true, silica: r[3] === true, limpeza: r[4] === true, obs: String(r[5] || ''), linha }));
}

function lerIntervalo() {
  const s = SpreadsheetApp.getActive().getSheetByName(ABA_CONFIG);
  const n = s && Number(s.getRange('B1').getValue());
  return n > 0 ? n : 90;
}

// ---------- Gravação ----------

/**
 * Novos registros vão para o fim da aba Cuidados; edições e exclusões usam o número da linha
 * lido pelo app, conferindo antes se a linha ainda é o mesmo registro (alguém pode ter mexido na planilha).
 */
function salvarCuidados(novos, edicoes, exclusoes) {
  const nomes = new Set(lerJogos().map((j) => j.nome));
  const valores = (c) => {
    if (!nomes.has(c.jogo)) throw new Error('Jogo não encontrado: ' + c.jogo);
    return [c.jogo, data(c.data), !!c.abertura, !!c.silica, !!c.limpeza, c.obs || ''];
  };
  const s = aba(ABA_CUIDADOS);
  const atuais = lerCuidados();
  const achar = (o) => {
    const mesmo = (c) => c.jogo === o.jogo && c.data === o.data && c.obs === o.obs;
    const r = atuais.find((c) => c.linha === o.linha && mesmo(c)) || atuais.find(mesmo);
    if (!r) throw new Error('O registro de ' + o.jogo + ' em ' + o.data + ' mudou na planilha. Recarregue o app.');
    return r.linha;
  };
  const linhasEdicao = edicoes.map((e) => achar(e.original));
  const linhasExclusao = exclusoes.map(achar).sort((a, b) => b - a); // de baixo para cima: apagar não desloca as outras
  edicoes.forEach((e, i) => s.getRange(linhasEdicao[i], 1, 1, 6).setValues([valores(e.cuidado)]));
  linhasExclusao.forEach((l) => s.deleteRow(l));
  if (!novos.length) return;
  const linhas = novos.map(valores);
  const inicio = proximaLinha(s);
  s.getRange(inicio, 1, linhas.length, 6).setValues(linhas);
  s.getRange(inicio, 2, linhas.length, 1).setNumberFormat('dd/mm/yyyy');
  s.getRange(inicio, 3, linhas.length, 3).insertCheckboxes();
}

function salvarJogo(j, original) {
  const s = aba(ABA_JOGOS);
  const nome = String(j.nome || '').trim();
  if (!nome) throw new Error('Nome vazio.');
  const linhas = linhasJogos();
  const existente = original ? linhas.find((l) => String(l.v[0]).trim() === original) : undefined;
  if (original && !existente) throw new Error('Jogo não encontrado: ' + original);
  if (linhas.some((l) => l !== existente && String(l.v[0]).trim().toLowerCase() === nome.toLowerCase())) {
    throw new Error('Já existe um jogo chamado ' + nome);
  }
  const linha = existente ? existente.linha : proximaLinha(s);
  s.getRange(linha, 1, 1, 7).setValues([[
    nome,
    !!j.acompanha,
    j.compraData ? data(j.compraData) : '',
    j.compraValor || '',
    !j.vendaData, // "Tenho": mantém o autofiltro da planilha
    j.vendaData ? data(j.vendaData) : '',
    j.vendaValor || '',
  ]]);
  if (!existente) {
    s.getRange(linha, 2).insertCheckboxes();
    s.getRange(linha, 5).insertCheckboxes();
    // copia da linha 2 as fórmulas de Abertura até Histórico (o Sheets ajusta a linha)
    s.getRange(2, C.abertura, 1, C.historico - C.abertura + 1)
      .copyTo(s.getRange(linha, C.abertura, 1, C.historico - C.abertura + 1), SpreadsheetApp.CopyPasteType.PASTE_NORMAL, false);
  }
  if (existente && original !== nome) {
    const cs = aba(ABA_CUIDADOS);
    if (cs.getLastRow() > 1) {
      const col = cs.getRange(2, 1, cs.getLastRow() - 1, 1);
      col.setValues(col.getValues().map((r) => [String(r[0]).trim() === original ? nome : r[0]]));
    }
  }
}

/**
 * Rodar uma vez no editor do Apps Script. As datas gravadas pelo app levam hora (meio-dia), então
 * TODAY()-data dava -0,5 no próprio dia. INT() descarta a hora: hoje = 0.
 * Colunas Tempo (I, K, M) = dias desde a data à esquerda (H, J, L), da linha 2 até o fim da aba.
 */
function corrigirFormulasTempo() {
  const s = aba(ABA_JOGOS);
  const fim = s.getMaxRows();
  [['I', 'H'], ['K', 'J'], ['M', 'L']].forEach(([col, ref]) => {
    const f = [];
    for (let r = 2; r <= fim; r++) f.push(['=IF(' + ref + r + '<>"";MINUS(TODAY();INT(' + ref + r + '));"")']);
    s.getRange(col + '2:' + col + fim).setFormulas(f);
  });
}

// ---------- Utilidades ----------

function aba(nome) {
  const s = SpreadsheetApp.getActive().getSheetByName(nome);
  if (!s) throw new Error('Aba não encontrada: ' + nome);
  return s;
}

/** Próxima linha livre pela coluna A. getLastRow() não serve: fórmulas e caixas de seleção pré-preenchidas nas outras colunas o inflam. */
function proximaLinha(s) {
  const a = s.getRange(1, 1, s.getMaxRows(), 1).getValues();
  let i = a.length;
  while (i > 1 && !String(a[i - 1][0]).trim()) i--;
  if (i + 1 > a.length) s.insertRowAfter(a.length);
  return i + 1;
}

function linhasJogos() {
  const s = aba(ABA_JOGOS);
  if (s.getLastRow() < 2) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, C.valorVenda).getValues()
    .map((v, i) => ({ v, linha: i + 2 }))
    .filter(({ v }) => String(v[0]).trim());
}

/** Date → 'aaaa-mm-dd'. */
function iso(v) {
  return v instanceof Date && !isNaN(v) ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd') : undefined;
}

/** 'aaaa-mm-dd' → Date ao meio-dia, para o fuso não trocar o dia. */
function data(s) {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
}

function numero(v) {
  return typeof v === 'number' && v ? v : undefined;
}
