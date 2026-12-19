import { expect, test } from 'vitest';
import { quando, recentes, ultimoCuidado, cicloRecente, unir, diasEntre, faixa, gastos, lerValor, rodizio, somarDias, status, type Cuidado, type Jogo } from './regras';

const c = (jogo: string, data: string, abertura = true): Cuidado => ({ jogo, data, abertura, silica: false, limpeza: !abertura, obs: '' });

test('regras do rodízio', () => {
  expect(diasEntre('2026-09-18', '2026-11-30')).toBe(73);
  expect(somarDias('2026-09-18', 90)).toBe('2026-12-17');
  expect([59, 60, 89, 90].map((d) => status(d, 90))).toEqual(['emdia', 'breve', 'breve', 'vencido']);
  expect([29, 30, 60, 90, 400].map((d) => faixa(d, 90))).toEqual([0, 1, 2, 3, 3]);

  const jogos: Jogo[] = [
    { nome: 'Jogo A', acompanha: true, compraData: '2024-01-01' },
    { nome: 'Jogo B', acompanha: true, compraData: '2026-11-20' },
    { nome: 'Vendido', acompanha: true, vendaData: '2026-03-01' },
    { nome: 'Fora', acompanha: false },
  ];
  // limpeza não conta como abertura; sem abertura usa a compra
  const r = rodizio(jogos, [c('Jogo A', '2026-09-18'), c('Jogo B', '2026-11-29', false)], 90, '2026-11-30');
  expect(r.map((i) => [i.jogo.nome, i.dias, i.vence])).toEqual([['Jogo A', 73, '2026-12-17'], ['Jogo B', 10, '2027-02-18']]);
});

test('jogos novos: acompanhados e sem nenhum cuidado', () => {
  const jogos: Jogo[] = [
    { nome: 'Velho', acompanha: true, compraData: '2024-01-01' },
    { nome: 'Novo', acompanha: true, compraData: '2026-11-28' },
    { nome: 'Não acompanha', acompanha: false, compraData: '2026-11-28' },
  ];
  const marca = (cs: Cuidado[]) => rodizio(jogos, cs, 90, '2026-11-30').map((i) => [i.jogo.nome, i.novo]);
  expect(marca([c('Velho', '2026-09-18')])).toEqual([['Velho', false], ['Novo', true]]);
  expect(marca([c('Velho', '2026-09-18'), c('Novo', '2026-11-30', false)])).toEqual([['Velho', false], ['Novo', false]]);
});

test('gastos e valores', () => {
  const g = gastos([{ nome: 'A', acompanha: true, compraData: '2024-03-10', compraValor: 100, vendaData: '2025-03-01', vendaValor: 80 }], [2024, 2025]);
  expect(g[2024].compras[2]).toBe(100);
  expect(g[2025].vendas[2]).toBe(80);
  expect([lerValor('1.234,56'), lerValor('98.81'), lerValor(''), lerValor('x')]).toEqual([1234.56, 98.81, undefined, undefined]);
});

test('ciclo de cuidado vira uma sessão só', () => {
  const limpeza: Cuidado = { jogo: 'A', data: '2026-08-20', abertura: false, silica: false, limpeza: true, obs: 'Sanol', linha: 5 };
  const abertura: Cuidado = { jogo: 'A', data: '2026-08-21', abertura: true, silica: true, limpeza: false, obs: '' };
  expect(cicloRecente([limpeza], 'A', '2026-08-21')).toBe(limpeza);
  expect(cicloRecente([limpeza], 'A', '2026-08-25')).toBeUndefined(); // passou da janela de 3 dias
  expect(cicloRecente([limpeza], 'B', '2026-08-21')).toBeUndefined();
  expect(unir(limpeza, abertura)).toEqual({ jogo: 'A', data: '2026-08-21', abertura: true, silica: true, limpeza: true, obs: 'Sanol', linha: 5 });
});

test('último cuidado: data mais recente do jogo; mesmo dia soma as ações', () => {
  expect(ultimoCuidado([c('A', '2026-11-26')], 'B')).toBeUndefined();
  const u = ultimoCuidado([c('A', '2026-11-29', false), c('B', '2026-12-01'), c('A', '2026-11-20')], 'A')!;
  expect([u.data, u.abertura, u.limpeza]).toEqual(['2026-11-29', false, true]);
  const dia = ultimoCuidado([c('A', '2026-11-29'), c('A', '2026-11-29', false), c('A', '2026-11-25')], 'A')!;
  expect([dia.data, dia.abertura, dia.silica, dia.limpeza]).toEqual(['2026-11-29', true, false, true]);
});

test('cuidados recentes: último de cada jogo, até 3 dias', () => {
  const r = recentes([c('A', '2026-11-26'), c('A', '2026-11-29', false), c('B', '2026-11-30'), c('C', '2026-11-25'), c('D', '2026-12-01')], '2026-11-30');
  expect([...r].map(([j, x]) => [j, x.data])).toEqual([['B', '2026-11-30'], ['A', '2026-11-29']]);
  expect(['2026-11-30', '2026-11-29', '2026-11-27'].map((d) => quando(d, '2026-11-30'))).toEqual(['Hoje', 'Ontem', 'Há 3 dias']);
});
