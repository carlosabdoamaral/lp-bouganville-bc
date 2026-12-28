// Desenhos próprios, com semente fixa: o mesmo build dá sempre a mesma buganvília.
// Nada aqui copia foto ou logotipo da casa.

const sorteio = (semente) => {
  let s = semente;
  return (max = 1, min = 0) => {
    s = (s * 16807) % 2147483647;
    return min + (max - min) * (s / 2147483647);
  };
};
const n = (v, casas = 1) => String(Number(v.toFixed(casas)));
const svg = (w, h, miolo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${miolo}</svg>`;

/* ───────── Buganvília ───────── */
export const TONS = ['#8F1650', '#A91D5E', '#C8276F', '#DB4386', '#EA6CA2'];
const VERDES = ['#3C5524', '#4F6B2F', '#6A8740'];
// Bráctea de 34 x 46, com a base na origem e a ponta para cima
const BRACTEA = 'M0 1C-5-2-17-10-17.5-23C-18-34-6-38 0-47C6-38 18-34 17.5-23C17-10 5-2 0 1Z';
const MEIA = 'M0 1C5-2 17-10 17.5-23C18-34 6-38 0-47Z';
const NERVURAS = 'M0-1V-41M0-9Q-7-13-11-22M0-9Q7-13 11-22M0-19Q-5-23-8-31M0-19Q5-23 8-31';
export const simboloBractea = (id = 'b', nervura = 0.34) =>
  `<g id="${id}"><path d="${BRACTEA}" fill="currentColor" stroke="#4B0F2C" stroke-opacity=".28" stroke-width=".9"/><path d="${MEIA}" fill="#3A0A22" opacity=".13"/><path d="${NERVURAS}" stroke="#fff" stroke-opacity="${nervura}" stroke-width="1.05" stroke-linecap="round" fill="none"/></g>`;
const FOLHA = 'M0 1C-13-8-15-30 0-48C15-30 13-8 0 1Z';
const folha = (x, y, g, k, c) =>
  `<g transform="translate(${n(x)} ${n(y)})rotate(${n(g, 0)})scale(${n(k, 2)})"><path d="${FOLHA}" fill="${c}"/><path d="M0 0V-40M0-14L-7-22M0-14L7-22M0-25L-5-32M0-25L5-32" stroke="#fff" stroke-opacity=".2" stroke-width="1.1" fill="none"/></g>`;
const MIOLO = '<circle r="4.6" fill="#FFF3D6"/><circle r="1.9" fill="#C9A24B"/>';
function flor(r, x, y, k, tom) {
  const g = r(360);
  const tres = [0, 1, 2].map((i) => `<use href="#b" transform="rotate(${n(g + i * 120 + r(11, -11), 0)})"/>`).join('');
  return `<g transform="translate(${n(x)} ${n(y)})scale(${n(k, 2)})" color="${TONS[tom]}">${tres}${MIOLO}</g>`;
}
// Cacho: flores escuras atrás, claras na frente, folhas saindo pela borda
function cacho(semente, flores) {
  const r = sorteio(semente);
  const pos = [];
  for (let t = 0; pos.length < flores && t < 900; t++) {
    const a = r(Math.PI * 2);
    const d = Math.sqrt(r()) * 70;
    const [x, y] = [120 + Math.cos(a) * d, 120 + Math.sin(a) * d];
    if (pos.every(([px, py]) => Math.hypot(px - x, py - y) > 33)) pos.push([x, y, d]);
  }
  let folhas = '';
  for (let i = 0; i < 6; i++) {
    const g = i * 60 + r(26, -26);
    folhas += folha(120 + Math.sin((g * Math.PI) / 180) * 52, 120 - Math.cos((g * Math.PI) / 180) * 52, g + r(24, -24), r(1.15, 0.8), VERDES[Math.floor(r(3))]);
  }
  pos.sort((a, b) => b[2] - a[2]);
  const f = pos.map(([x, y], i) => flor(r, x, y, r(0.98, 0.74), Math.min(4, Math.max(0, Math.round((i / pos.length) * 3.4 + r(1.2, -0.7)))))).join('');
  return svg(240, 240, `<defs>${simboloBractea()}</defs>${folhas}${f}`);
}
const CACHOS = Array.from({ length: 6 }, (_, i) => () => cacho(311 + i * 977, 8 + (i % 3)));

// Ponto e direção em uma linha suave que passa por todos os pontos
function naCurva(pts, t) {
  const p = t * (pts.length - 1);
  const i = Math.min(Math.floor(p), pts.length - 2);
  const u = p - i;
  const [a, b, c, d] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
  const m = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3);
  return [m(0), m(1)];
}
const linha = (pts, passos = 26) => 'M' + Array.from({ length: passos + 1 }, (_, i) => naCurva(pts, i / passos).map((v) => n(v)).join(' ')).join('L');

/* Cada ramo é uma caixa com caule (imagem) e cachos (posições que o HTML usa).
   hastes: pontos, largura da massa no começo, quantos cachos, tamanho do cacho */
const RAMOS = {
  topo: { w: 800, h: 900, semente: 21, hastes: [
    { pts: [[830, -30], [660, 28], [470, 8], [270, 34], [90, -18]], larg: 40, q: 17, k: 190 },
    { pts: [[822, 0], [782, 150], [796, 320], [752, 500], [770, 610]], larg: 40, q: 13, k: 178 },
    { pts: [[468, 10], [452, 110], [466, 215]], larg: 16, q: 5, k: 130 },
    { pts: [[110, -10], [92, 70], [116, 165]], larg: 14, q: 4, k: 122 },
  ] },
  canto: { w: 160, h: 230, semente: 5, hastes: [
    { pts: [[178, -4], [120, 20], [56, 26]], larg: 8, q: 5, k: 100 },
    { pts: [[170, 10], [138, 80], [150, 150], [150, 205]], larg: 9, q: 7, k: 98 },
  ] },
  passagem: { w: 420, h: 900, semente: 77, hastes: [
    { pts: [[440, -90], [352, 60], [396, 210], [372, 340], [402, 480], [416, 650], [408, 830]], larg: 20, q: 17, k: 176 },
    { pts: [[370, 90], [270, 150], [170, 128], [96, 168]], larg: 14, q: 6, k: 132 },
  ] },
  rodape: { w: 700, h: 700, semente: 141, hastes: [
    { pts: [[690, 740], [600, 560], [660, 380], [560, 230], [640, 60], [560, -30]], larg: 56, q: 20, k: 200 },
    { pts: [[600, 240], [450, 180], [320, 216], [210, 160]], larg: 22, q: 8, k: 150 },
    { pts: [[620, 560], [480, 600], [380, 690]], larg: 26, q: 7, k: 168 },
  ] },
};
export function ramo(nome) {
  const { w, h, semente, hastes } = RAMOS[nome];
  const r = sorteio(semente);
  const cachos = hastes.flatMap(({ pts, larg, q, k }, j) =>
    Array.from({ length: q }, (_, i) => {
      const t = (i + 0.5) / q;
      const [x, y] = naCurva(pts, t);
      const L = larg * (1 - t * 0.7);
      return { x: ((x + r(L, -L)) / w) * 100, y: ((y + r(L, -L)) / h) * 100, k: ((k * r(1.08, 0.8) * (1 - t * 0.28)) / w) * 100, g: r(360), v: Math.floor(r(6)), t: Math.min(1, t + j * 0.12), haste: j };
    }),
  );
  return { w, h, cachos };
}
const caule = (nome) => () => {
  const { w, h, hastes } = RAMOS[nome];
  const k = w < 200 ? 0.4 : 1;
  return svg(w, h, `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${hastes
    .map(({ pts }) => `<path d="${linha(pts)}" stroke="#2E1119" stroke-width="${n(9 * k)}"/><path d="${linha(pts)}" stroke="#7D5A45" stroke-width="${n(4 * k)}"/>`)
    .join('')}</g>`);
};

// Ramo que liga os três passos
function galho() {
  const pts = [[-20, 70], [180, 34], [420, 62], [660, 26], [900, 58], [1120, 24], [1340, 46]];
  const r = sorteio(9);
  let f = '';
  for (let i = 0; i < 26; i++) {
    const [x, y] = naCurva(pts, (i + 0.5) / 26);
    f += folha(x, y, (i % 2 ? 35 : 145) + r(30, -30), r(0.92, 0.5), VERDES[Math.floor(r(3))]);
  }
  return svg(1320, 120, `${f}<path d="${linha(pts, 40)}" fill="none" stroke="#B48A6B" stroke-width="5" stroke-linecap="round"/>`);
}

const comFlor = (w, h, miolo) => svg(w, h, `<defs>${simboloBractea()}</defs>${miolo}`);

/* ───────── Casa ───────── */
const C = { parede: '#5E2C3D', sombra: '#4B2230', noite: '#2B131C', luz: '#F3CE8E', creme: '#FFF6E3', branco: '#fff', malva: '#B09AA2', calcada: '#CDB9BF', piso: '#D9A561', petala: '#FBE9F0' };
const ret = (x, y, w, h, c, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}"${extra}/>`;
const p = (d, c, extra = '') => `<path d="${d}" fill="${c}"${extra}/>`;

function janela(x, y, w, h, { m = 14, vaso = false } = {}) {
  return [
    ret(x - m + 8, y - m + 12, w + 2 * m, h + 2 * m + 8, C.sombra),
    ret(x - m, y - m, w + 2 * m, h + 2 * m, C.branco),
    ret(x, y, w, h, C.luz),
    p(`M${x} ${y}h${w * 0.26}q-4 ${h * 0.5}-16 ${h}H${x}Z M${x + w} ${y}h${-w * 0.26}q4 ${h * 0.5} 16 ${h}H${x + w}Z`, C.creme),
    p(`M${x + w * 0.1} ${y}v${h}M${x + w * 0.18} ${y}q-1 ${h * 0.5}-6 ${h}M${x + w * 0.9} ${y}v${h}M${x + w * 0.82} ${y}q1 ${h * 0.5} 6 ${h}`, 'none', ` stroke="#E9CFA0" stroke-width="2"`),
    ret(x + w / 2 - m * 0.3, y, m * 0.6, h, C.branco),
    ret(x, y + h * 0.33, w, m * 0.6, C.branco),
    ret(x - m - 10, y + h + m, w + 2 * m + 20, m, C.branco),
    ret(x - m - 2, y + h + 2 * m, w + 2 * m + 4, 6, C.sombra),
    vaso ? '' : '',
  ].join('');
}
const vasinho = (x, y, k) => {
  const r = sorteio(71);
  return `<g transform="translate(${n(x)} ${n(y)})scale(${n(k, 3)})">${[-70, -20, 30, 75].map((g, i) => folha(0, -6, g, 0.8, VERDES[i % 3])).join('')}${[[-24, -20, 0.5, 1], [22, -24, 0.52, 2], [-4, -40, 0.55, 3], [4, -14, 0.46, 0]].map(([a, b, e, t]) => flor(r, a, b, e, t)).join('')}</g>`;
};
// Porta aberta: moldura branca, corredor aceso, folha da porta aberta para dentro
function porta(x, y, w, h) {
  const m = w * 0.085;
  return [
    ret(x - m + 9, y - m + 12, w + 2 * m, h + m - 12, C.sombra),
    ret(x - m, y - m, w + 2 * m, h + m, C.branco),
    ret(x, y, w, h, C.luz),
    p(`M${x} ${y + h}L${x + w * 0.2} ${y + h * 0.86}H${x + w}V${y + h}Z`, C.piso),
    p(`M${x + w * 0.2} ${y}H${x}V${y + h}L${x + w * 0.2} ${y + h * 0.86}Z`, '#E3B670'),
    // quadro e aparador no fundo do corredor
    ret(x + w * 0.4, y + h * 0.27, w * 0.27, h * 0.15, C.branco),
    ret(x + w * 0.43, y + h * 0.285, w * 0.21, h * 0.12, '#EA6CA2'),
    ret(x + w * 0.33, y + h * 0.62, w * 0.42, h * 0.025, C.parede),
    ret(x + w * 0.36, y + h * 0.64, w * 0.025, h * 0.22, C.parede),
    ret(x + w * 0.695, y + h * 0.64, w * 0.025, h * 0.22, C.parede),
    p(`M${x + w * 0.49} ${y + h * 0.62}q${-w * 0.05} ${-h * 0.05} 0 ${-h * 0.075}h${w * 0.1}q${w * 0.05} ${h * 0.025} 0 ${h * 0.075}Z`, C.branco),
    vasinho(x + w * 0.54, y + h * 0.553, w / 188),
    // folha da porta
    p(`M${x + w} ${y}L${x + w * 0.8} ${y + h * 0.035}V${y + h * 0.9}L${x + w} ${y + h}Z`, '#F7EDF1'),
    p(`M${x + w * 0.96} ${y + h * 0.07}L${x + w * 0.84} ${y + h * 0.09}V${y + h * 0.42}L${x + w * 0.96} ${y + h * 0.43}ZM${x + w * 0.96} ${y + h * 0.5}L${x + w * 0.84} ${y + h * 0.485}V${y + h * 0.83}L${x + w * 0.96} ${y + h * 0.89}Z`, '#DFCBD2'),
    `<circle cx="${n(x + w * 0.828)}" cy="${n(y + h * 0.5)}" r="${n(w * 0.018)}" fill="#C9A24B"/>`,
  ].join('');
}
const plaquinha = (x, y, k = 1) =>
  `<g transform="translate(${x} ${y})scale(${k})"><rect x="3" y="5" width="70" height="40" fill="${C.sombra}"/><rect width="70" height="40" fill="#fff"/><g fill="none" stroke="${C.sombra}" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 11H24L16 30"/><path d="M40 11Q31 15 31 24A5.4 5.4 0 1 0 41.8 24A5.4 5.4 0 0 0 31 24"/><path d="M48 15Q49 10.500 53.500 10.500Q58.500 10.500 58.500 15Q58.500 19 48 30H59"/></g></g>`;

// Lado direito da fachada; a calçada inteira é outra imagem
function fachada() {
  return comFlor(800, 900, [
    p('M178 778H424L470 900H126Z', '#EDE1E5'),
    p('M178 778H424L430 794H172Z', C.branco),
    porta(206, 318, 188, 460),
    plaquinha(434, 452, 1),
    janela(538, 372, 90, 238, { m: 12 }),
    janela(692, 372, 90, 238, { m: 12 }),
  ].join(''));
}
function calcada() {
  let g = ret(0, 0, 1600, 117, C.calcada);
  let l = '';
  for (let x = 0; x <= 1700; x += 100) l += `M${x} 0L${x - 34} 117`;
  g += p(`${l}M0 46H1600`, 'none', ` stroke="${C.malva}" stroke-width="2"`);
  return svg(1600, 117, g);
}
// Faixa da frente no celular: porta e janelas baixas
function fachadaBaixa() {
  return comFlor(600, 330, [
    p('M196 290H404L430 330H170Z', '#EDE1E5'),
    janela(28, 78, 106, 132, { m: 9 }),
    porta(236, 26, 128, 264),
    plaquinha(388, 122, 0.72),
    janela(464, 78, 106, 132, { m: 9 }),
  ].join(''));
}

/* ───────── Quartos vistos pela janela ───────── */
const PAR = '#F3CE8E';
function quartoBase(w, h) {
  return [
    ret(0, 0, w, h, PAR),
    `<ellipse cx="${w / 2}" cy="${h * 0.34}" rx="${w * 0.42}" ry="${h * 0.4}" fill="#FADDA9"/>`,
    ret(0, h - 96, w, 96, '#C98F54'),
    ret(0, h - 104, w, 12, '#FFF6E3'),
  ].join('');
}
const ar = (x, y) =>
  `<g transform="translate(${x} ${y})"><rect x="5" y="8" width="190" height="52" rx="8" fill="#E2B46C"/><rect width="190" height="52" rx="8" fill="#fff"/><path d="M12 38H178" stroke="${C.calcada}" stroke-width="4"/><circle cx="172" cy="16" r="4" fill="#C8276F"/></g>`;
const abajur = (x, y) =>
  `<g transform="translate(${x} ${y})"><circle cx="0" cy="-66" r="62" fill="#FFF0CC" opacity=".75"/><path d="M-24-44L-14-88H14L24-44Z" fill="#fff"/><path d="M-3-44H3V-12H-3ZM-15-12H15V-4H-15Z" fill="${C.sombra}"/></g>`;
const criado = (x, y, w = 78, h = 100) => ret(x, y, w, h, C.sombra) + ret(x + 7, y + 10, w - 14, 34, '#7A4355') + ret(x + 7, y + 52, w - 14, h - 62, '#7A4355') + `<circle cx="${x + w / 2}" cy="${y + 27}" r="4" fill="${C.luz}"/>`;
// Cama de frente: cabeceira, dois travesseiros, lençol dobrado, colcha e toalhas
function cama(x, chao, w, colcha = '#C8276F', dobra = '#A91D5E') {
  const t = chao - 250;
  const tr = w * 0.4;
  return [
    p(`M${x - 14} ${chao - 20}V${t + 34}Q${x - 14} ${t} ${x + 22} ${t}H${x + w - 22}Q${x + w + 14} ${t} ${x + w + 14} ${t + 34}V${chao - 20}Z`, C.sombra),
    p(`M${x + 8} ${t + 26}H${x + w - 8}V${t + 110}H${x + 8}Z`, C.parede),
    `<rect x="${n(x + w * 0.06)}" y="${t + 52}" width="${n(tr)}" height="66" rx="22" fill="#fff"/><rect x="${n(x + w * 0.54)}" y="${t + 52}" width="${n(tr)}" height="66" rx="22" fill="#fff"/>`,
    p(`M${n(x + w * 0.1)} ${t + 106}Q${n(x + w * 0.26)} ${t + 114} ${n(x + w * 0.42)} ${t + 106}M${n(x + w * 0.58)} ${t + 106}Q${n(x + w * 0.74)} ${t + 114} ${n(x + w * 0.9)} ${t + 106}`, 'none', ` stroke="${C.calcada}" stroke-width="4" stroke-linecap="round"`),
    p(`M${x - 4} ${t + 124}Q${x + w / 2} ${t + 100} ${x + w + 4} ${t + 124}V${chao - 34}H${x - 4}Z`, '#fff'),
    p(`M${x - 8} ${t + 150}Q${x + w / 2} ${t + 126} ${x + w + 8} ${t + 150}V${chao - 22}Q${x + w / 2} ${chao - 14} ${x - 8} ${chao - 22}Z`, colcha),
    p(`M${x - 8} ${t + 150}Q${x + w / 2} ${t + 126} ${x + w + 8} ${t + 150}V${t + 172}Q${x + w / 2} ${t + 148} ${x - 8} ${t + 172}Z`, dobra),
    p(`M${n(x + w * 0.2)} ${t + 178}L${n(x + w * 0.16)} ${chao - 24}M${n(x + w * 0.8)} ${t + 178}L${n(x + w * 0.84)} ${chao - 24}`, 'none', ` stroke="${dobra}" stroke-width="4" stroke-linecap="round"`),
    // toalhas dobradas
    `<g transform="translate(${n(x + w / 2)} ${t + 166})"><rect x="-52" y="-8" width="104" height="19" rx="9" fill="#fff"/><rect x="-44" y="-26" width="88" height="19" rx="9" fill="${C.petala}"/><path d="M-44 2H40M-36-16H32" stroke="${C.calcada}" stroke-width="2.5" stroke-linecap="round"/></g>`,
    ret(x + 2, chao - 22, 16, 22, C.sombra),
    ret(x + w - 18, chao - 22, 16, 22, C.sombra),
  ].join('');
}
function beliche(x, chao, w) {
  const andar = (y, c, d) => [
    `<rect x="${x + 20}" y="${y - 40}" width="${w - 40}" height="42" rx="8" fill="#fff"/>`,
    `<rect x="${x + 26}" y="${y - 62}" width="98" height="34" rx="16" fill="#fff"/><path d="M${x + 38} ${y - 33}H${x + 112}" stroke="${C.calcada}" stroke-width="3" stroke-linecap="round"/>`,
    p(`M${x + 138} ${y - 48}H${x + w - 30}Q${x + w - 20} ${y - 48} ${x + w - 20} ${y - 38}V${y + 2}H${x + 138}Z`, c),
    ret(x + 138, y - 48, 26, 50, d),
    ret(x, y, w, 24, C.sombra),
  ].join('');
  const t = chao - 430;
  return [
    ret(x + 14, chao - 236, w - 28, 150, '#E0AE68'),
    andar(chao - 86, '#7A4355', C.parede),
    andar(chao - 268, '#DB4386', '#C8276F'),
    // grade de cima
    ret(x + 150, t + 78, w - 160, 11, C.sombra),
    ...[0, 1, 2, 3].map((i) => ret(x + 176 + i * ((w - 210) / 3), t + 84, 9, 60, C.sombra)),
    ret(x - 6, t + 30, 20, 400, C.sombra),
    ret(x + w - 14, t + 30, 20, 400, C.sombra),
    // escada
    p(`M${x + w - 104} ${t + 72}L${x + w - 118} ${chao}M${x + w - 44} ${t + 72}L${x + w - 58} ${chao}`, 'none', ` stroke="${C.noite}" stroke-width="10"`),
    p([0, 1, 2, 3, 4].map((i) => `M${n(x + w - 107 - i * 2.4)} ${t + 118 + i * 62}h60`).join(''), 'none', ` stroke="${C.noite}" stroke-width="9"`),
  ].join('');
}
const armario = (x, chao, w = 170, h = 470) => [
  ret(x, chao - h, w, h - 14, C.parede),
  ret(x - 8, chao - h - 12, w + 16, 16, C.sombra),
  ret(x + 10, chao - h + 18, w / 2 - 15, h - 54, '#7A4355'),
  ret(x + w / 2 + 5, chao - h + 18, w / 2 - 15, h - 54, '#7A4355'),
  ret(x + w / 2 - 14, chao - h * 0.56, 5, 44, C.luz),
  ret(x + w / 2 + 9, chao - h * 0.56, 5, 44, C.luz),
  ret(x + 8, chao - 14, 16, 14, C.sombra),
  ret(x + w - 24, chao - 14, 16, 14, C.sombra),
].join('');
// Quadro com uma flor só
const quadro = (x, y, w, h, semente) => {
  const r = sorteio(semente);
  return `${ret(x + 6, y + 8, w, h, '#E2B46C')}${ret(x, y, w, h, '#fff')}${ret(x + 9, y + 9, w - 18, h - 18, C.petala)}<g>${folha(x + w / 2, y + h / 2, 160, 0.8, VERDES[1])}${flor(r, x + w / 2, y + h / 2 - 4, 0.95, 2)}</g>`;
};

const suite = () =>
  comFlor(1200, 700, [
    quartoBase(1200, 700),
    armario(70, 640),
    ar(405, 84),
    criado(298, 540, 70),
    abajur(333, 540),
    cama(390, 640, 330),
    quadro(505, 214, 106, 122, 31),
    beliche(792, 640, 344),
  ].join(''));
const standard = () =>
  comFlor(600, 700, [
    quartoBase(600, 700),
    ar(196, 84),
    quadro(152, 200, 100, 122, 47),
    quadro(330, 200, 100, 122, 53),
    criado(24, 540, 64),
    abajur(56, 540),
    cama(106, 640, 372, '#7A4355', C.parede),
    armario(512, 640),
  ].join(''));

function vaso(x, chao, k, semente) {
  const r = sorteio(semente);
  const g = [[-74, -150], [-40, -196], [4, -214], [48, -186], [84, -140], [-12, -168], [34, -146], [-44, -146], [8, -126], [-96, -112], [110, -100]];
  return `<g transform="translate(${x} ${chao})scale(${k})"><path d="M0-40Q-8-120-70-152M0-40Q4-140 6-206M0-40Q20-120 82-138M0-40Q-40-90-96-110M0-40Q50-80 108-100" fill="none" stroke="#7D5A45" stroke-width="5"/>${[-130, -60, 20, 70, 130, 160].map((a, i) => folha((i - 2.5) * 34, -140 + Math.abs(i - 2.5) * 16, a, 0.95, VERDES[i % 3])).join('')}${g.map(([a, b], i) => flor(r, a, b, r(0.95, 0.75), i % 5)).join('')}<path d="M-28-78H28Q22-62 38-40Q48-10 28 0H-28Q-48-10-38-40Q-22-62-28-78Z" fill="#fff"/><path d="M10-78H28Q22-62 38-40Q48-10 28 0H8Q26-20 14-48Q8-62 10-78Z" fill="${C.calcada}"/></g>`;
}
function sala() {
  const [w, h, chao] = [1200, 800, 700];
  return comFlor(w, h, [
    ret(0, 0, w, h, '#F6DDE6'),
    ret(0, chao - 40, w, h, '#C98F54'),
    ret(0, chao - 52, w, 14, '#fff'),
    // janela aberta para a parede de fora, com a buganvília
    ret(96, 96, 330, 356, '#fff'),
    ret(114, 114, 294, 320, C.parede),
    '<clipPath id="v"><path d="M114 114H408V434H114Z"/></clipPath><g clip-path="url(#v)">',
    ...[[380, 130, 1.3, 1], [330, 118, 1.15, 0], [396, 196, 1.35, 3], [344, 182, 1.05, 2], [280, 128, 1, 3], [390, 262, 1.1, 4], [232, 118, 0.8, 1]].map(([x, y, k, t], i) => (i < 4 ? folha(x, y, 200 + i * 28, 1.3, VERDES[i % 3]) : '') + flor(sorteio(91 + i * 7), x, y, k, t)),
    '</g>',
    ret(256, 114, 10, 320, '#fff'),
    ret(80, 452, 362, 18, '#fff'),
    ret(88, 470, 346, 7, '#E0BCC9'),
    // luminária de pé
    `<circle cx="1060" cy="238" r="150" fill="#FBE9F0"/>`,
    p('M1000 268L1026 176H1094L1120 268Z', C.luz),
    ret(1056, 268, 8, chao - 268, C.sombra),
    ret(1018, chao - 6, 84, 10, C.sombra),
    quadro(610, 150, 132, 158, 13),
    quadro(772, 186, 100, 122, 29),
    `<ellipse cx="640" cy="${chao + 42}" rx="500" ry="46" fill="#EDC48A"/><ellipse cx="640" cy="${chao + 42}" rx="440" ry="36" fill="none" stroke="#fff" stroke-width="4"/>`,
    // sofá
    `<rect x="470" y="396" width="506" height="230" rx="38" fill="${C.parede}"/>`,
    `<path d="M723 410V560" stroke="${C.sombra}" stroke-width="5"/>`,
    `<rect x="430" y="478" width="104" height="196" rx="34" fill="${C.sombra}"/><rect x="912" y="478" width="104" height="196" rx="34" fill="${C.sombra}"/>`,
    `<rect x="520" y="548" width="204" height="78" rx="20" fill="#7A4355"/><rect x="724" y="548" width="204" height="78" rx="20" fill="#7A4355"/>`,
    ret(520, 618, 408, 48, C.parede),
    ret(462, 672, 18, 36, C.noite), ret(966, 672, 18, 36, C.noite),
    `<rect x="548" y="462" width="104" height="98" rx="18" transform="rotate(-9 600 510)" fill="#C8276F"/><rect x="800" y="462" width="104" height="98" rx="18" transform="rotate(8 850 510)" fill="${C.luz}"/>`,
    // mesa e vaso
    vaso(300, 640, 1.22, 63),
    ret(196, 636, 250, 16, C.noite),
    ret(214, 652, 12, 92, C.noite), ret(416, 652, 12, 92, C.noite),
    ret(396, 622, 0, 0, C.noite),
    `<rect x="366" y="622" width="62" height="14" rx="3" fill="#C8276F"/><rect x="372" y="610" width="52" height="12" rx="3" fill="#fff"/>`,
  ].join(''));
}

/* ───────── Casa inteira, para "Como chegar" ───────── */
function casaInteira() {
  const r = sorteio(33);
  let telhas = '';
  for (let x = 150; x < 1050; x += 30) telhas += `M${x} 214a15 13 0 0 0 30 0`;
  const flores = [];
  const hastes = [[[1070, 196], [900, 214], [720, 206], [600, 236], [470, 214]], [[1046, 200], [1010, 320], [1030, 450], [1004, 540]], [[610, 226], [512, 262], [504, 360]]];
  for (const [j, pts] of hastes.entries()) {
    const q = [46, 28, 13][j];
    for (let i = 0; i < q; i++) {
      const t = (i + r()) / q;
      const [x, y] = naCurva(pts, Math.min(t, 1));
      const L = 34 * (1 - t * 0.6);
      flores.push([x + r(L, -L), y + r(L, -L), r(0.74, 0.5), Math.floor(r(5)), r(360)]);
    }
  }
  const arvore = (x, k, c, d) => `<g transform="translate(${x} 572)scale(${k})"><path d="M-7 0V-150H7V0Z" fill="${C.sombra}"/><path d="M-92-150Q-110-214-58-236Q-40-290 12-276Q74-282 82-228Q118-190 84-146Q40-116 0-130Q-54-112-92-150Z" fill="${c}"/><path d="M12-276Q74-282 82-228Q118-190 84-146Q40-116 0-130Q60-180 12-276Z" fill="${d}"/></g>`;
  return comFlor(1800, 675, [
    ret(0, 0, 1800, 675, '#F9DCC4'),
    `<circle cx="420" cy="150" r="80" fill="#FFF0DC"/>`,
    p('M0 440Q180 380 360 420T760 410T1180 400T1500 390T1800 430V600H0Z', '#EFC3C8'),
    arvore(150, 1.15, '#6A8740', '#4F6B2F'), arvore(1640, 1.25, '#6A8740', '#4F6B2F'), arvore(1476, 0.8, '#4F6B2F', '#3C5524'),
    ret(0, 452, 1800, 120, '#EBD3DB'), ret(0, 444, 1800, 12, '#fff'),
    p(Array.from({ length: 30 }, (_, i) => `M${i * 62} 456V572`).join(''), 'none', ' stroke="#DCBCC7" stroke-width="3"'),
    ret(0, 572, 1800, 60, C.calcada),
    p(Array.from({ length: 27 }, (_, i) => `M${i * 70} 572L${i * 70 - 18} 632`).join('') + 'M0 600H1800', 'none', ` stroke="${C.malva}" stroke-width="2"`),
    ret(0, 632, 1800, 43, '#6B4553'),
    ret(0, 630, 1800, 7, C.malva),
    '<g transform="translate(300 0)">',
    ret(150, 214, 900, 356, C.parede),
    ret(150, 214, 900, 20, C.sombra),
    p('M120 214L196 122H1004L1080 214Z', '#A95A48'),
    p('M196 122H1004L1010 130H190Z', '#8E4638'),
    p(Array.from({ length: 29 }, (_, i) => `M${n(210 + i * 28)} 130L${n(150 + i * 32)} 210`).join(''), 'none', ' stroke="#8E4638" stroke-width="3"'),
    p(telhas, '#A95A48'),
    janela(232, 300, 128, 150, { m: 11 }),
    porta(540, 300, 122, 270),
    plaquinha(690, 392, 0.8),
    janela(780, 300, 128, 150, { m: 11 }),
    ret(150, 562, 900, 10, '#fff'),
    ret(530, 562, 142, 10, C.luz),
    p('M526 572H676L700 632H502Z', '#fff'),
    `<g fill="none" stroke-linecap="round">${hastes.map((h) => `<path d="${linha(h)}" stroke="#2E1119" stroke-width="6"/>`).join('')}</g>`,
    flores.filter((_, i) => i % 3 === 0).map(([x, y, k, , g], i) => folha(x, y, g, k * 1.25, VERDES[i % 3])).join(''),
    flores.map(([x, y, k, t]) => flor(r, x, y, k, t)).join(''),
    '</g>',
  ].join(''));
}

// Mala e chave: a consulta termina na porta
function mala() {
  return comFlor(420, 300, [
    `<ellipse cx="200" cy="284" rx="190" ry="12" fill="${C.calcada}"/>`,
    `<path d="M136 96V58Q136 44 150 44H222Q236 44 236 58V96" fill="none" stroke="${C.sombra}" stroke-width="13"/>`,
    `<rect x="40" y="92" width="292" height="188" rx="22" fill="${C.parede}"/>`,
    ret(92, 92, 26, 188, '#7A4355'), ret(254, 92, 26, 188, '#7A4355'),
    ret(88, 150, 34, 22, C.luz), ret(250, 150, 34, 22, C.luz),
    folha(196, 176, 200, 1.5, VERDES[1]), folha(180, 176, 80, 1.4, VERDES[2]), folha(180, 180, 310, 1.4, VERDES[0]),
    flor(sorteio(17), 186, 184, 1.35, 3),
    // chave com etiqueta
    `<path d="M232 66Q330 84 352 152" fill="none" stroke="${C.noite}" stroke-width="4"/><g transform="translate(334 184)rotate(8)"><circle cx="18" cy="-14" r="19" fill="none" stroke="#C9A24B" stroke-width="10"/><path d="M18 5V78M18 58H34M18 74H38" stroke="#C9A24B" stroke-width="10" fill="none"/></g>`,
  ].join(''));
}

export const favicone = () => svg(64, 64, `<defs>${simboloBractea()}</defs>${ret(0, 0, 64, 64, C.parede)}<g transform="translate(32 36)scale(.62)" color="#EA6CA2"><use href="#b"/><use href="#b" transform="rotate(120)"/><use href="#b" transform="rotate(240)"/>${MIOLO}</g>`);

export const DESENHOS = {
  ...Object.fromEntries(CACHOS.map((f, i) => [`cacho-${i}`, f])),
  ...Object.fromEntries(Object.keys(RAMOS).map((k) => [`caule-${k}`, caule(k)])),
  galho, fachada, 'fachada-baixa': fachadaBaixa, calcada, suite, standard, sala, 'casa-inteira': casaInteira, mala,
};
