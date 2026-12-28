// Aceite no navegador (Chrome instalado): npm run navegador. Nada é enviado: window.open é trocado por um registro.
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { spawnSync } from 'node:child_process';
import { readFile, rm, readdir } from 'node:fs/promises';
import { serve } from '../scripts/dev.mjs';

const falhas = [];
let certos = 0;
const ok = (cond, msg) => (cond ? certos++ : (falhas.push(msg), console.log(' x', msg)));
const servidor = await serve('dist', 4183);
const RAIZ = 'http://127.0.0.1:4183/';
const navegador = await chromium.launch({ channel: 'chrome' });
const PAGS = { pt: '', es: 'es/', en: 'en/' };
const textos = Object.fromEntries(await Promise.all(Object.keys(PAGS).map(async (i) => [i, JSON.parse(await readFile(`content/${i}.json`, 'utf8'))])));
const secao = async (nome, fn) => {
  const antes = [certos, falhas.length];
  try { await fn(); } catch (e) { ok(false, `${nome}: ${e.message.split('\n')[0]}`); }
  console.log(`${falhas.length > antes[1] ? 'FALHA' : 'ok'}  ${nome} (${certos - antes[0]})`);
};
// abre com rede vigiada: nenhum pedido pode sair do próprio site
const externos = [];
async function abre(rota, vp, opcoes = {}) {
  const ctx = await navegador.newContext({ viewport: vp, ...opcoes });
  await ctx.route('**/*', (r) => {
    if (r.request().url().startsWith(RAIZ)) return r.continue();
    externos.push(r.request().url());
    return r.abort();
  });
  await ctx.addInitScript(() => {
    window.abertos = [];
    window.open = (u) => (window.abertos.push(u), null);
  });
  const p = await ctx.newPage();
  p.erros = [];
  p.on('pageerror', (e) => p.erros.push(e.message));
  await p.goto(RAIZ + rota);
  await p.evaluate(() => document.fonts.ready.then(() => 1));
  if (opcoes.reducedMotion) await p.waitForTimeout(150);
  return p;
}
const fecha = (p) => p.context().close();
const DESK = { width: 1440, height: 900 };
const CEL = { width: 390, height: 844 };

await secao('sem rolagem lateral nem texto cortado, 3 idiomas x 8 larguras', async () => {
  for (const rota of [...Object.values(PAGS), 'privacidade/', 'es/privacidad/', 'en/privacy/'])
    for (const width of [320, 360, 390, 768, 1024, 1280, 1440, 1920]) {
      const p = await abre(rota, { width, height: width < 600 ? 700 : 900 }, { reducedMotion: 'reduce' });
      const r = await p.evaluate(() => ({
        lado: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth,
        cortes: [...document.querySelectorAll('h1,h1 span,h2,h3,p,a,button,dt,dd,label span,summary')]
          .filter((e) => e.offsetParent && !e.closest('.menu,.cena,.sr,.ramo'))
          .filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1 || e.scrollWidth > e.clientWidth + 2 && !e.closest('blockquote,.passos__n') && getComputedStyle(e).display !== 'inline'); })
          .map((e) => e.className || e.textContent.slice(0, 30)),
      }));
      ok(r.lado <= 0, `${rota || 'pt'} ${width}: rolagem lateral de ${r.lado}`);
      ok(!r.cortes.length, `${rota || 'pt'} ${width}: cortado ${r.cortes}`);
      await fecha(p);
    }
});

await secao('topo: h1, abertura e botão sem rolar; flores e porta longe do texto', async () => {
  for (const [i, rota] of Object.entries(PAGS))
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932], [768, 1024], [900, 700], [1024, 768], [1200, 800], [1280, 640], [1280, 720], [1366, 625], [1366, 768], [1440, 700], [1440, 900], [1536, 730], [1920, 1080], [844, 390]]) {
      const p = await abre(rota, { width: w, height: h }, { reducedMotion: 'reduce' });
      const r = await p.evaluate(() => {
        const caixas = [...document.querySelectorAll('.hero h1 > span,.hero__abertura,.hero__acoes a,.hero__prova,.hero__previa,.topo__nome,.topo__nav a,.topo .idiomas a')]
          .filter((e) => e.offsetParent)
          .flatMap((e) => { const l = document.createRange(); l.selectNodeContents(e); return [...l.getClientRects()]; });
        // o desenho do cacho ocupa um círculo de 40% da caixa
        const flores = [...document.querySelectorAll('.hero .cacho')].filter((e) => e.offsetParent).map((e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, r: e.offsetWidth * 0.4 }; });
        const toca = flores.filter((f) => caixas.some((c) => Math.hypot(Math.max(c.left - f.x, 0, f.x - c.right), Math.max(c.top - f.y, 0, f.y - c.bottom)) < f.r)).length;
        const casa = document.querySelector('.cena__casa').getBoundingClientRect();
        return { toca, n: flores.length, cabeca: document.querySelector('.topo').getBoundingClientRect().bottom, h1t: document.querySelector('.hero h1').getBoundingClientRect().top, botao: document.querySelector('[data-botao-topo]').getBoundingClientRect().bottom, previa: document.querySelector('.hero__previa').getBoundingClientRect().bottom,
          h1d: Math.max(...[...document.querySelectorAll('.hero h1 > span')].map((e) => { const l = document.createRange(); l.selectNodeContents(e); return l.getBoundingClientRect().right; })),
          porta: casa.width ? casa.left + casa.width * 0.237 : innerWidth, chao: casa.width ? casa.bottom - casa.height * 0.13 : 1e9 };
      });
      const onde = `${i} ${w}x${h}`;
      ok(r.botao <= h, `${onde}: botão em ${r.botao}`);
      ok(r.h1t >= r.cabeca, `${onde}: h1 em ${r.h1t} sob o menu ${r.cabeca}`);
      ok(!r.toca, `${onde}: ${r.toca} cachos sobre texto`);
      ok(r.n <= (w < 900 ? 24 : 60) && r.n > 5, `${onde}: ${r.n} cachos`);
      ok(r.h1d < r.porta - 6, `${onde}: h1 ${r.h1d} encosta na porta ${r.porta}`);
      ok(r.previa <= r.chao, `${onde}: texto sobre a calçada`);
      await fecha(p);
    }
});

await secao('menu: cortina anima, toque rápido, foco e Esc', async () => {
  const p = await abre('', CEL);
  await p.waitForTimeout(300);
  const clica = (s) => p.evaluate((x) => document.querySelector(x).click(), s);
  await clica('[data-abre-menu]');
  ok(await p.evaluate(() => document.querySelector('.menu').getAnimations({ subtree: true }).length > 0), 'menu sem animação');
  await p.waitForTimeout(100);
  await clica('.menu__fechar');
  await p.waitForTimeout(100);
  await clica('[data-abre-menu]');
  await p.waitForTimeout(1200);
  const aberto = await p.evaluate(() => ({ v: getComputedStyle(document.querySelector('.menu')).visibility, c: getComputedStyle(document.querySelector('.menu')).clipPath, i: document.querySelector('main').inert, f: document.activeElement.className }));
  ok(aberto.v === 'visible' && /^inset\(0(px|%)?\)$/.test(aberto.c) && aberto.i, `reabrir em 200 ms: ${JSON.stringify(aberto)}`);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.menu')).backgroundColor === 'rgb(94, 44, 61)'), 'menu fora da cor');
  const am = await new AxeBuilder({ page: p }).include('.menu').analyze();
  ok(!am.violations.length, `axe no menu: ${am.violations.map((v) => v.id)}`);
  ok(aberto.f === 'menu__fechar', 'foco não entrou no menu');
  for (let i = 0; i < 9; i++) await p.keyboard.press('Tab');
  ok(await p.evaluate(() => Boolean(document.activeElement.closest('.menu'))), 'foco escapou do menu');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.menu')).visibility === 'hidden' && !document.querySelector('main').inert && document.activeElement.matches('[data-abre-menu]')), 'Esc não fechou direito');
  await p.click('[data-abre-menu]');
  await p.click('.menu__lista li:nth-child(4) a');
  await p.waitForTimeout(1500);
  ok(await p.evaluate(() => Math.abs(document.querySelector('#chegar').getBoundingClientRect().top) < 200 && getComputedStyle(document.documentElement).overflowY !== 'hidden'), 'link do menu não levou à seção');
  ok(!p.erros.length, `erros ${p.erros}`);
  await fecha(p);
});

for (const [i, rota] of Object.entries(PAGS))
  await secao(`pedido de datas em ${i}`, async () => {
    const t = textos[i];
    const p = await abre(rota, CEL, { reducedMotion: 'reduce' });
    for (const id of ['standard', 'suite']) {
      await p.click(`[data-escolhe=${id}]`);
      await p.waitForTimeout(80);
      ok(await p.evaluate((x) => document.querySelector(`[name=suite][value=${x}]`).checked && document.activeElement.id === 'chegada', id), `${id}: opção ou foco`);
    }
    await p.click('[data-pedido] button[type=submit]');
    ok((await p.textContent('#erro-chegada')) === t.datas.erros.chegada && (await p.textContent('#erro-saida')) === t.datas.erros.saida, 'erros de vazio');
    ok(await p.evaluate(() => document.activeElement.id === 'chegada' && abertos.length === 0), 'foco no primeiro erro');
    const min = await p.getAttribute('#chegada', 'min');
    ok(min === new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()), `mínimo ${min}`);
    await p.fill('#chegada', '2027-01-15');
    ok((await p.getAttribute('#saida', 'min')) === '2027-01-16', 'saída mínima');
    await p.fill('#saida', '2027-01-15');
    await p.click('[data-pedido] button[type=submit]');
    ok((await p.textContent('#erro-saida')) === t.datas.erros.ordem, 'saída igual à chegada');
    await p.fill('#saida', '2027-01-18');
    await p.fill('#chegada', '2027-01-19');
    ok((await p.inputValue('#saida')) === '' && (await p.textContent('#erro-saida')) === t.datas.erros.ordem, 'saída inválida limpa e avisa');
    await p.fill('#chegada', '2027-01-15');
    await p.fill('#saida', '2027-01-20');
    await p.selectOption('#criancas', '2');
    ok((await p.locator('[data-idades] select').count()) === 2 && !(await p.isVisible('.lotacao')), 'duas idades, sem aviso com 4 pessoas');
    await p.click('[data-pedido] button[type=submit]');
    ok((await p.textContent('#erro-idades')) === t.datas.erros.idades, 'erro das idades');
    await p.selectOption('#idade-1', '6');
    await p.selectOption('#idade-2', '9');
    ok((await p.textContent('#erro-idades')) === '', 'erro das idades não saiu');
    await p.selectOption('#adultos', '3');
    ok((await p.textContent('.lotacao')) === t.datas.lotacao.suite, 'aviso acima de 4 pessoas');
    await p.check('[name=carro]');
    await p.fill('#nota', 'chegamos às 21h & de carro');
    await p.focus('[name=suite]:checked');
    await p.keyboard.press('ArrowRight');
    ok(await p.evaluate(() => document.querySelector('[name=suite]:checked').value === 'standard'), 'setas na escolha');
    ok((await p.textContent('.lotacao')) === t.datas.lotacao.standard, 'aviso da Standard');
    await p.click('[data-pedido] button[type=submit]');
    const abertos = await p.evaluate(() => window.abertos);
    ok(abertos.length === 1 && abertos[0].startsWith('https://wa.me/5547991964551?text='), 'link do WhatsApp');
    const msg = new URL(abertos[0]).searchParams.get('text');
    ok(msg.split('\n').length === 9 && msg.startsWith(t.mensagem.inicio) && msg.endsWith(t.mensagem.fim) && msg.includes('às 21h & de carro') && msg.includes(t.datas.opcoes.standard.join(', ')) && msg.includes('(6 '), `mensagem: ${msg}`);
    ok(await p.isVisible('[data-aberto]') && (await p.getAttribute('[data-aberto] a', 'href')) === abertos[0], 'aviso de pedido aberto');
    ok((await p.inputValue('#chegada')) === '2027-01-15' && (await p.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)) === 0, 'campos ficam, nada guardado');
    ok(!p.erros.length, `erros ${p.erros}`);
    await fecha(p);
  });

await secao('ano digitado pela metade não dispara aviso', async () => {
  const p = await abre('', CEL);
  await p.click('.pedido button[type=submit]');
  await p.waitForTimeout(100);
  await p.fill('#chegada', '0202-01-15');
  ok(!/hoje/.test(await p.textContent('#erro-chegada')), 'aviso no meio da digitação');
  await p.fill('#chegada', '2020-01-15');
  ok(/hoje/.test(await p.textContent('#erro-chegada')), 'chegada passada não avisou');
  await fecha(p);
});

await secao('conteúdo visível sem JavaScript, com erro no arquivo e com movimento reduzido', async () => {
  const escondidos = () =>
    [...document.querySelectorAll('main h1,main h2,main h3,main p,main dd,main figcaption,main .janela__vao,.passos li,.passos__n svg')]
      .filter((e) => !e.closest('.so-js,.sem-js,details:not([open]),.cena,.passos__n') && !e.matches('.erro'))
      .filter((e) => { let o = 1; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); o *= c.opacity; if (/100%|34%|50%/.test(c.clipPath) || c.visibility === 'hidden' || c.display === 'none') return true; } return o < 1; })
      .map((e) => e.className || e.textContent.slice(0, 25));
  let p = await abre('', CEL, { javaScriptEnabled: false });
  ok(await p.isVisible('.sem-js a') && !(await p.isVisible('form.pedido')), 'sem JS: link do WhatsApp');
  await p.screenshot({ path: '/dev/null', type: 'png' }).catch(() => {});
  await fecha(p);
  // mesmo CSS sem a classe js, medido com JS ligado
  p = await abre('', CEL);
  await p.evaluate(() => document.documentElement.classList.remove('js'));
  await p.waitForTimeout(1200);
  let e = await p.evaluate(escondidos);
  ok(!e.length, `sem JS escondido: ${e}`);
  await fecha(p);
  const ctx = await navegador.newContext({ viewport: CEL });
  await ctx.route('**/site.js', (r) => r.fulfill({ status: 500, body: '' }));
  p = await ctx.newPage();
  await p.goto(RAIZ);
  await p.waitForTimeout(3000);
  await p.waitForTimeout(1000);
  e = await p.evaluate(escondidos);
  ok(!e.length, `site.js com erro 500: ${e}`);
  await ctx.close();
  // arquivo que chega depois da rede de segurança: o formulário volta
  const lento = await navegador.newContext({ viewport: CEL });
  await lento.route('**/site.js', async (r) => { await new Promise((s) => setTimeout(s, 3800)); await r.continue(); });
  p = await lento.newPage();
  await p.goto(RAIZ);
  await p.waitForTimeout(1500);
  ok(await p.evaluate(() => window.siteNoAr && document.documentElement.classList.contains('js')) && (await p.isVisible('form.pedido')), 'conexão lenta: formulário não voltou');
  await lento.close();
  p = await abre('', CEL, { reducedMotion: 'reduce' });
  await p.waitForTimeout(300);
  e = await p.evaluate(escondidos);
  ok(!e.length, `movimento reduzido: ${e}`);
  await fecha(p);
});

await secao('cabeçalho, barra do celular, mapa e troca de idioma', async () => {
  let p = await abre('', CEL);
  const vai = async (y) => { await p.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await p.waitForTimeout(1000); };
  const barra = () => p.evaluate(() => getComputedStyle(document.querySelector('.barra-movel')).visibility);
  ok((await barra()) === 'hidden', 'barra visível no topo');
  await vai(1500);
  ok((await barra()) === 'visible' && (await p.evaluate(() => document.querySelector('.barra-movel a').offsetHeight)) >= 48, 'barra não entrou');
  ok(await p.evaluate(() => document.querySelector('.topo').getBoundingClientRect().bottom <= 0), 'cabeçalho não sumiu');
  await vai(1300);
  ok(await p.evaluate(() => document.querySelector('.topo').getBoundingClientRect().top === 0), 'cabeçalho não voltou');
  await vai(await p.evaluate(() => document.querySelector('#datas').getBoundingClientRect().top + scrollY));
  ok((await barra()) === 'hidden', 'barra sobre o formulário');
  await vai(await p.evaluate(() => scrollY - 60));
  await p.click('.topo [hreflang=en]');
  await p.waitForLoadState();
  ok(p.url().endsWith('/en/index.html#datas'), `idioma perdeu a seção: ${p.url()}`);
  const n = externos.length;
  ok(n === 0, `pedidos externos antes do toque: ${externos}`);
  await p.click('[data-carrega-mapa]');
  await p.waitForTimeout(400);
  ok(externos.length > 0 && externos.every((u) => u.startsWith('https://www.google.com/maps')), 'mapa não carregou depois do toque');
  ok(await p.evaluate(() => document.activeElement.tagName === 'IFRAME'), 'foco perdido no mapa');
  ok(!(await p.isVisible('.placa')) && !(await p.isVisible('.chegar__legenda')), 'placa ou legenda sobre o mapa');
  await fecha(p);
  p = await abre('', DESK);
  await vai(2000); await vai(1700);
  ok(await p.evaluate(() => { const t = document.querySelector('.topo'); return t.getBoundingClientRect().top === 0 && getComputedStyle(t).visibility === 'visible'; }), 'cabeçalho no computador não voltou');
  await vai(0);
  ok(await p.evaluate(() => !document.querySelector('.topo').classList.contains('topo--barra')), 'cabeçalho não voltou à parede');
  await fecha(p);
});

await secao('título não fica atrás do cabeçalho nem da barra', async () => {
  const p = await abre('', CEL, { reducedMotion: 'reduce' });
  for (const id of ['suites', 'casa', 'reservar', 'datas', 'chegar', 'perguntas']) {
    await p.evaluate((x) => { location.hash = ''; location.hash = x; }, id);
    await p.waitForTimeout(150);
    const y = await p.evaluate((x) => { const t = document.querySelector('.topo').getBoundingClientRect(); return document.querySelector(`#${x} h2`).getBoundingClientRect().top - Math.max(0, t.bottom); }, id);
    ok(y >= 0, `${id}: título ${y}px sob o cabeçalho`);
  }
  await fecha(p);
});

await secao('teclado: do topo ao rodapé, foco visível e alvos de 44 px', async () => {
  for (const vp of [DESK, CEL]) {
    const p = await abre('', vp, { reducedMotion: 'reduce' });
    const vistos = [];
    for (let k = 0; k < 70; k++) {
      await p.keyboard.press('Tab');
      await p.waitForTimeout(120);
      const r = await p.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return null;
        const alvo = e.matches('.tipos input') ? e.nextElementSibling : e;
        const b = alvo.getBoundingClientRect();
        const c = getComputedStyle(alvo);
        const barra = document.querySelector('.barra-movel.visivel');
        const coberto = barra && !barra.contains(e) && b.top > innerHeight - 76;
        return { t: (e.textContent || e.id || e.name).trim().slice(0, 30), foco: parseFloat(c.outlineWidth) >= 3 && c.outlineStyle !== 'none', tela: b.bottom > 0 && b.top < innerHeight, h: b.height, coberto, fim: Boolean(e.closest('footer')) && e.getAttribute('hreflang') === 'en' };
      });
      if (!r) break;
      vistos.push(r.t);
      ok(r.foco && r.tela && !r.coberto, `${vp.width} foco: ${JSON.stringify(r)}`);
      if (r.fim) break;
    }
    ok(vistos.length > 22, `${vp.width}: só ${vistos.length} paradas`);
    const pequenos = await p.evaluate(() => [...document.querySelectorAll('a,button,select,input,summary,textarea')].filter((e) => e.offsetParent && !e.closest('.menu,.pular,.pedido__aberto') && !e.matches('.pular,[type=checkbox]')).map((e) => [e.textContent.trim().slice(0, 20) || e.id, Math.round(e.getBoundingClientRect().height), Math.round(e.getBoundingClientRect().width)]).filter((x) => x[1] < 44 || x[2] < 44));
    ok(vp === DESK ? pequenos.length <= 1 : !pequenos.length, `${vp.width}: alvo pequeno ${JSON.stringify(pequenos)}`);
    await fecha(p);
  }
});

await secao('axe (WCAG 2.2 AA) em 6 páginas e 2 larguras', async () => {
  for (const rota of [...Object.values(PAGS), 'privacidade/', 'es/privacidad/', 'en/privacy/'])
    for (const vp of [CEL, DESK]) {
      const p = await abre(rota, vp, { reducedMotion: 'reduce' });
      const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      ok(!r.violations.length, `${rota || 'pt'} ${vp.width}: ${r.violations.map((v) => `${v.id} ${v.nodes.slice(0, 2).map((x) => x.target)}`)}`);
      await fecha(p);
    }
});

await secao('zoom de 200% (720x450) e celular deitado', async () => {
  for (const vp of [{ width: 720, height: 450 }, { width: 844, height: 390 }]) {
    const p = await abre('', vp, { reducedMotion: 'reduce' });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${vp.width}: rolagem lateral`);
    await fecha(p);
  }
});

servidor.close();
await secao('versões telefone e produção', async () => {
  const gera = (env, SAIDA) => spawnSync('node', ['scripts/build.mjs'], { env: { ...process.env, ...env, SAIDA } }).status;
  ok(gera({ CANAL: 'telefone' }, '.teste-tel') === 0 && gera({ MODO: 'producao' }, '.teste-prod') === 0, 'build das variantes');
  for (const [i, r] of [['pt', ''], ['es', 'es/'], ['en', 'en/']]) {
    for (const x of [`${r}index.html`, `${r}${textos[i].privacidade.rota}index.html`]) {
      const h = await readFile(`.teste-tel/${x}`, 'utf8');
      ok(!/wa\.me|WhatsApp/i.test(h) && h.includes(textos[i].telefone.cta) && h.includes('tel:+5547991964551'), `telefone ${x}`);
      const q = await readFile(`.teste-prod/${x}`, 'utf8');
      ok(!/noindex/.test(q) && !q.includes(textos[i].rodape.demonstracao) && !q.includes(textos[i].ui.previa), `produção ${x}`);
    }
  }
  ok((await readdir('.teste-prod')).includes('sitemap.xml') && /Sitemap/.test(await readFile('.teste-prod/robots.txt', 'utf8')), 'sitemap em produção');
  const s = await serve('.teste-tel', 4183);
  const p = await navegador.newPage({ viewport: CEL });
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  await p.goto('http://127.0.0.1:4183/');
  await p.waitForTimeout(500);
  ok(!erros.length, `telefone com erro: ${erros}`);
  await p.close();
  s.close();
  await rm('.teste-tel', { recursive: true });
  await rm('.teste-prod', { recursive: true });
});

await navegador.close();
console.log(`\n${certos} conferências certas, ${falhas.length} falhas`);
process.exit(falhas.length ? 1 : 0);
