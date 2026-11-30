/**
 * BGM · API da planilha (Google Apps Script, publicado como "App da Web").
 *
 * Abas:
 *   Jogos     → a planilha atual: Jogo | Acompanha | Compra | Valor | Tenho | Venda | Valor |
 *               Abertura | Troca sílica | Limpeza | Histórico   (cabeçalho na linha 1)
 *               Abertura, Troca sílica, Limpeza e Histórico viram fórmulas sobre Cuidados (ver migrar()).
 *   Cuidados  → Jogo | Data | Abertura | Sílica | Limpeza | Observação   (uma linha por sessão)
 *   Config    → B1 = intervalo em dias (padrão 90)
 *
 * Instalação: veja apps-script/README.md.
 */

const ABA_JOGOS = 'Jogos'; // ajuste se a aba atual tiver outro nome
const ABA_CUIDADOS = 'Cuidados';
const ABA_CONFIG = 'Config';
const C = { jogo: 1, acompanha: 2, compra: 3, valorCompra: 4, tenho: 5, venda: 6, valorVenda: 7, abertura: 8, silica: 9, limpeza: 10, historico: 11 };

// ---------- API ----------

function doGet(e) {
  return responder(() => {
    autorizar(e.parameter.chave);
    return { jogos: lerJogos(), cuidados: lerCuidados(), intervalo: lerIntervalo() };
  });
}

function doPost(e) {
  return responder(() => {
    const corpo = JSON.parse(e.postData.contents);
    autorizar(corpo.chave);
    const trava = LockService.getScriptLock();
    trava.waitLock(15000);
    try {
      if (corpo.acao === 'cuidados') adicionarCuidados(corpo.cuidados);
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
  try { r = f(); } catch (err) { r = { erro: String(err && err.message || err) }; }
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
    acompanha: simNao(v[C.acompanha - 1]),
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
    .filter((r) => r[0] && iso(r[1]))
    .map((r) => ({ jogo: String(r[0]).trim(), data: iso(r[1]), abertura: r[2] === true, silica: r[3] === true, limpeza: r[4] === true, obs: String(r[5] || '') }));
}

function lerIntervalo() {
  const s = SpreadsheetApp.getActive().getSheetByName(ABA_CONFIG);
  const n = s && Number(s.getRange('B1').getValue());
  return n > 0 ? n : 90;
}

// ---------- Gravação ----------

function adicionarCuidados(lista) {
  const nomes = new Set(lerJogos().map((j) => j.nome));
  const linhas = lista.map((c) => {
    if (!nomes.has(c.jogo)) throw new Error('Jogo não encontrado: ' + c.jogo);
    return [c.jogo, data(c.data), !!c.abertura, !!c.silica, !!c.limpeza, c.obs || ''];
  });
  if (!linhas.length) return;
  const s = aba(ABA_CUIDADOS);
  const r = s.getRange(s.getLastRow() + 1, 1, linhas.length, 6);
  r.setValues(linhas);
  s.getRange(r.getRow(), 2, linhas.length, 1).setNumberFormat('dd/mm/yyyy');
  s.getRange(r.getRow(), 3, linhas.length, 3).insertCheckboxes();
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
  const linha = existente ? existente.linha : s.getLastRow() + 1;
  const antes = existente ? existente.v : (linhas[0] ? linhas[0].v : []); // jogo novo: copia o formato da primeira linha
  s.getRange(linha, 1, 1, 7).setValues([[
    nome,
    comoAntes(antes[C.acompanha - 1], j.acompanha),
    j.compraData ? data(j.compraData) : '',
    j.compraValor || '',
    comoAntes(antes[C.tenho - 1], !j.vendaData), // mantém o autofiltro "Tenho" da planilha
    j.vendaData ? data(j.vendaData) : '',
    j.vendaValor || '',
  ]]);
  if (!existente) formulas(s, linha);
  if (existente && original !== nome) {
    const cs = aba(ABA_CUIDADOS);
    if (cs.getLastRow() > 1) {
      const col = cs.getRange(2, 1, cs.getLastRow() - 1, 1);
      col.setValues(col.getValues().map((r) => [r[0] === original ? nome : r[0]]));
    }
  }
}

/** Fórmulas das colunas derivadas (sintaxe em inglês: o Apps Script não usa a do idioma da planilha). */
function formulas(s, linha) {
  const ult = (col) => `=IF(COUNTIFS(${ABA_CUIDADOS}!A:A,$A${linha},${ABA_CUIDADOS}!${col}:${col},TRUE)=0,"",` +
    `MAXIFS(${ABA_CUIDADOS}!B:B,${ABA_CUIDADOS}!A:A,$A${linha},${ABA_CUIDADOS}!${col}:${col},TRUE))`;
  const f = (r) => `FILTER(${ABA_CUIDADOS}!${r}2:${r},${ABA_CUIDADOS}!A2:A=$A${linha})`;
  const hist = `=IFERROR(ARRAYFORMULA(TEXTJOIN(CHAR(10),TRUE,SORT(TEXT(${f('B')},"dd/mm/yy")&": "&IF(${f('F')}="","(sem observação)",${f('F')}),${f('B')},FALSE))),"")`;
  s.getRange(linha, C.abertura, 1, 4).setFormulas([[ult('C'), ult('D'), ult('E'), hist]]);
  s.getRange(linha, C.abertura, 1, 3).setNumberFormat('dd/mm/yyyy');
}

// ---------- Migração (rodar uma vez, pelo editor) ----------

/**
 * Cria a aba Cuidados a partir das colunas Histórico, Abertura, Troca sílica e Limpeza,
 * e troca essas colunas por fórmulas. Antes, guarda uma cópia da aba Jogos.
 * Cada linha "dd/mm/aa: texto" do Histórico vira uma sessão com Abertura marcada.
 * As datas de Troca sílica e Limpeza marcam a sessão do mesmo dia, ou criam uma sessão só com aquela ação.
 */
function migrar() {
  const ss = SpreadsheetApp.getActive();
  const existente = ss.getSheetByName(ABA_CUIDADOS);
  if (existente && existente.getLastRow() > 1) throw new Error('A aba Cuidados já tem dados; a migração já foi feita.');

  const jogos = aba(ABA_JOGOS);
  jogos.copyTo(ss).setName(ABA_JOGOS + ' (antes da migração)');

  const sessoes = [];
  const naoLidas = [];
  for (const { v } of linhasJogos()) {
    const nome = String(v[0]).trim();
    const doJogo = {};
    const sessao = (d) => (doJogo[d] = doJogo[d] || { jogo: nome, data: d, abertura: false, silica: false, limpeza: false, obs: [] });
    let anterior;
    for (const bruta of String(v[C.historico - 1] || '').split('\n')) {
      const t = bruta.trim();
      if (!t) continue;
      const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\s*:?\s*(.*)$/);
      if (m) {
        const ano = m[3].length === 2 ? '20' + m[3] : m[3];
        anterior = sessao(`${ano}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`);
        anterior.abertura = true;
        if (m[4]) anterior.obs.push(m[4]);
      } else if (anterior) {
        anterior.obs.push(t); // continuação da linha anterior
      } else {
        naoLidas.push(nome + ': ' + t);
      }
    }
    const marcar = (col, acao) => { const d = iso(v[col - 1]); if (d) sessao(d)[acao] = true; };
    marcar(C.abertura, 'abertura');
    marcar(C.silica, 'silica');
    marcar(C.limpeza, 'limpeza');
    Object.keys(doJogo).forEach((d) => sessoes.push(doJogo[d]));
  }
  sessoes.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));

  const cs = existente || ss.insertSheet(ABA_CUIDADOS);
  cs.getRange(1, 1, 1, 6).setValues([['Jogo', 'Data', 'Abertura', 'Sílica', 'Limpeza', 'Observação']]).setFontWeight('bold');
  cs.setFrozenRows(1);
  adicionarCuidados(sessoes.map((s) => Object.assign({}, s, { obs: s.obs.join(' ') })));

  for (const { linha } of linhasJogos()) formulas(jogos, linha);

  if (!ss.getSheetByName(ABA_CONFIG)) ss.insertSheet(ABA_CONFIG).getRange('A1:B1').setValues([['Intervalo (dias)', 90]]);

  Logger.log(`${sessoes.length} sessões criadas.` + (naoLidas.length ? `\nLinhas do Histórico sem data (ficaram só na cópia):\n${naoLidas.join('\n')}` : ''));
}

// ---------- Utilidades ----------

function aba(nome) {
  const s = SpreadsheetApp.getActive().getSheetByName(nome);
  if (!s) throw new Error('Aba não encontrada: ' + nome);
  return s;
}

function linhasJogos() {
  const s = aba(ABA_JOGOS);
  if (s.getLastRow() < 2) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, C.historico).getValues()
    .map((v, i) => ({ v, linha: i + 2 }))
    .filter(({ v }) => String(v[0]).trim());
}

/** Date ou 'dd/mm/aaaa' → 'aaaa-mm-dd'. */
function iso(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const m = String(v || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (!m) return undefined;
  return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

/** 'aaaa-mm-dd' → Date no fuso da planilha (meio-dia, para não virar o dia). */
function data(s) {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
}

function numero(v) {
  if (typeof v === 'number') return v || undefined;
  const t = String(v || '').replace(/[R$\s.]/g, '').replace(',', '.');
  const n = Number(t);
  return t && isFinite(n) && n ? n : undefined;
}

/** Caixa de seleção, 'Sim', 'S', 'x', 'TRUE' → verdadeiro. */
function simNao(v) {
  if (typeof v === 'boolean') return v;
  return /^(sim|s|x|true|verdadeiro|1)$/i.test(String(v).trim());
}

/** Grava no mesmo formato que a célula já usava (caixa de seleção ou Sim/Não). */
function comoAntes(antigo, valor) {
  return typeof antigo === 'boolean' ? !!valor : valor ? 'Sim' : 'Não';
}
