import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { hojeNaCasa, somaDias, formataData, valida, passaDoLimite, textoIdades, montaMensagem, linkWhatsapp } from '../src/js/pedido.js';

const m = {};
for (const i of ['pt', 'es', 'en']) m[i] = JSON.parse(await readFile(new URL(`../content/${i}.json`, import.meta.url))).mensagem;
const base = { suite: 'Suíte, casal e beliche', chegada: '2027-01-15', saida: '2027-01-19', adultos: '2', criancas: 2, idades: ['6', '9'], carro: true, nota: 'chegamos no fim da tarde' };

test('hoje segue o fuso de Balneário Camboriú', () => {
  assert.equal(hojeNaCasa(new Date('2026-12-27T02:30:00Z')), '2026-12-26');
  assert.equal(hojeNaCasa(new Date('2026-12-27T03:30:00Z')), '2026-12-27');
});
test('soma dias atravessa mês, ano e fevereiro', () => {
  assert.equal(somaDias('2026-12-31', 1), '2027-01-01');
  assert.equal(somaDias('2028-02-28', 1), '2028-02-29');
  assert.equal(somaDias('2027-02-28', 1), '2027-03-01');
});
test('data no formato de cada idioma', () => {
  assert.equal(formataData('2027-01-15', m.pt.meses), '15/01/2027');
  assert.equal(formataData('2027-01-15', m.es.meses), '15/01/2027');
  assert.equal(formataData('2027-01-05', m.en.meses), '5 Jan 2027');
});
test('validação: vazia, passada, igual, anterior e certa', () => {
  const hoje = '2026-12-26';
  const v = (x) => valida({ ...base, ...x }, hoje);
  assert.deepEqual(v({ chegada: '', saida: '' }), { chegada: 'chegada', saida: 'saida' });
  assert.deepEqual(v({ chegada: '2026-12-25' }), { chegada: 'passada' });
  assert.deepEqual(v({ saida: '2027-01-15' }), { saida: 'ordem' });
  assert.deepEqual(v({ saida: '2027-01-14' }), { saida: 'ordem' });
  assert.deepEqual(v({ chegada: hoje, saida: '2026-12-27' }), {});
  assert.deepEqual(v({ idades: ['3', ''] }), { idades: 'idades' });
  assert.deepEqual(v({ criancas: 0, idades: [] }), {});
});
test('aviso só acima do limite de cada suíte', () => {
  assert.equal(passaDoLimite({ adultos: '2', criancas: 2 }, 4), false);
  assert.equal(passaDoLimite({ adultos: '2', criancas: 3 }, 4), true);
  assert.equal(passaDoLimite({ adultos: '4', criancas: 0 }, 4), false);
  assert.equal(passaDoLimite({ adultos: '4', criancas: 1 }, 4), true);
  assert.equal(passaDoLimite({ adultos: '2', criancas: 1 }, 2), true);
});
test('idades por extenso', () => {
  assert.equal(textoIdades(['3', '7'], m.pt), '3 e 7 anos');
  assert.equal(textoIdades(['1'], m.pt), '1 ano');
  assert.equal(textoIdades(['0'], m.pt), 'menos de 1 ano');
  assert.equal(textoIdades(['7', '0', '3'], m.pt), 'menos de 1 ano, 3 e 7 anos');
  assert.equal(textoIdades(['3', '7'], m.es), '3 y 7 años');
  assert.equal(textoIdades(['3', '7'], m.en), '3 and 7 years old');
  assert.equal(textoIdades(['6', '1'], m.pt), '1 e 6 anos');
  assert.equal(textoIdades(['1'], m.en), '1 year old');
});
test('mensagem em português igual à especificação', () => {
  assert.equal(
    montaMensagem(base, m.pt),
    'Oi! Vi o site da Bouganville e quero consultar datas.\nSuíte: Suíte, casal e beliche\nChegada: 15/01/2027\nSaída: 19/01/2027\nAdultos: 2\nCrianças: 2 (6 e 9 anos)\nDe carro: sim\nRecado: chegamos no fim da tarde\nTem vaga? Qual é o valor e como fazemos para reservar?',
  );
});
test('mensagem em espanhol e inglês', () => {
  assert.equal(
    montaMensagem({ ...base, suite: 'Suite, matrimonial y cucheta', nota: '' }, m.es),
    '¡Hola! Vi el sitio de Bouganville y quiero consultar fechas.\nSuite: Suite, matrimonial y cucheta\nLlegada: 15/01/2027\nSalida: 19/01/2027\nAdultos: 2\nNiños: 2 (6 y 9 años)\nEn auto: sí\n¿Hay lugar? ¿Cuál es el valor y cómo reservamos?',
  );
  assert.equal(
    montaMensagem({ ...base, suite: 'Suite, double and bunk bed', nota: 'late arrival' }, m.en),
    'Hi! I saw the Bouganville website and would like to check dates.\nSuite: Suite, double and bunk bed\nArrival: 15 Jan 2027\nDeparture: 19 Jan 2027\nAdults: 2\nChildren: 2 (6 and 9 years old)\nBy car: yes\nNote: late arrival\nDo you have a room? What is the price and how do we book?',
  );
});
test('linhas sem resposta somem', () => {
  const s = montaMensagem({ suite: '', chegada: '', saida: '', adultos: '2', criancas: 0, idades: [], carro: false, nota: '  ' }, m.pt);
  assert.equal(s.split('\n').length, 3);
});
test('link leva acento, quebra de linha e símbolos inteiros', () => {
  const texto = montaMensagem({ ...base, nota: 'mala & bicicleta #2 + 50%' }, m.pt);
  const link = linkWhatsapp('5547991964551', texto);
  assert.ok(link.startsWith('https://wa.me/5547991964551?text=Oi!%20Vi'));
  assert.equal(new URL(link).searchParams.get('text'), texto);
  assert.ok(link.includes('%0A'));
});
