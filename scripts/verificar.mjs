// Confere o dist/ contra os critérios automáticos. Uso: npm run verificar
import { readFile, readdir, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';

const falhas = [];
let certos = 0;
const ok = (cond, msg) => (cond ? certos++ : falhas.push(msg));
const f = JSON.parse(await readFile('content/fatos.json', 'utf8'));
const paginas = ['index.html', 'privacidade/index.html', 'es/index.html', 'es/privacidad/index.html', 'en/index.html', 'en/privacy/index.html'];
const PROIBIDOS = [
  /(?<!\p{L})(desayuno|breakfast|varanda|balc[oó]n|balcony|l1nk|encurtador|mbps|transfer[eê]ncia|transferencia|garantid[oa]s?|garantizad[oa]s?|guaranteed|aggregateRating|priceRange)(?!\p{L})/iu,
  /café da manhã/i, /\d\s?(m|metros|meters|metres|min|minutos|minutes)(?!\p{L})/iu,
  /melhor preço|mejor precio|best price|mais barato/i, /R\$/, /[—–]/, /\{\{\s*\w|\w\s*\}\}(?!\W)|undefined|lorem|\[object|NaN/i, /foto aqui/i, /casa mar|campeche/i,
];
const existe = (p) => stat(p).then(() => true, () => false);

// chaves iguais nos idiomas (o build também barra)
const chaves = (o, p = '') => (o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => chaves(v, `${p}.${k}`)) : [p]).filter((c) => !/\.traduzido$|mensagem\.meses/.test(c));
const json = Object.fromEntries(await Promise.all(['pt', 'es', 'en'].map(async (i) => [i, JSON.parse(await readFile(`content/${i}.json`, 'utf8'))])));
for (const i of ['es', 'en']) ok(JSON.stringify(chaves(json.pt).sort()) === JSON.stringify(chaves(json[i]).sort()), `chaves diferentes: ${i}`);
// avaliações literais nos três idiomas
for (const i of ['es', 'en']) ok(json.pt.avaliacoes.falas.every((x, k) => x.texto === json[i].avaliacoes.falas[k].texto), `avaliação alterada: ${i}`);

for (const pg of paginas) {
  const html = await readFile(`dist/${pg}`, 'utf8');
  const visivel = [
    html.replace(/<head>[\s\S]*?<\/head>/, '').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' '),
    ...[...html.matchAll(/(?:alt|aria-label|content|title)="([^"]*)"/g)].map((x) => x[1]),
    ...[...html.matchAll(/<title>(.*?)<\/title>/g)].map((x) => x[1]),
    ...[...html.matchAll(/<script type="application\/[^>]*>([\s\S]*?)<\/script>/g)].map((x) => x[1]),
  ].join('\n');
  for (const re of PROIBIDOS) ok(!re.test(visivel), `${pg}: termo ${re} -> ${visivel.match(re)?.[0]}`);
  ok(f.modo !== 'demonstracao' || /<meta name="robots" content="noindex, nofollow">/.test(html), `${pg}: sem noindex`);
  ok((html.match(/<h1/g) || []).length === 1, `${pg}: h1`);
  ok((html.match(/hreflang="x-default"/g) || []).length === 1 && (html.match(/<link rel="alternate"/g) || []).length === 4, `${pg}: hreflang`);
  ok(/<html lang="(pt-BR|es|en)">/.test(html) && /rel="canonical"/.test(html), `${pg}: lang ou canonical`);
  const desc = html.match(/name="description" content="([^"]*)"/)[1];
  ok(desc.length > 30 && desc.length <= 160, `${pg}: description com ${desc.length}`);
  for (const [, j] of html.matchAll(/<script type="application\/[^>]*>([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(j); certos++; } catch { falhas.push(`${pg}: JSON inválido`); }
  }
  ok(html.includes(`href="${f.instagram}"`), `${pg}: Instagram`);
  ok(!html.includes('application/ld+json') || html.includes(`"sameAs":["${f.instagram}"]`), `${pg}: sameAs`);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
  ok(new Set(ids).size === ids.length, `${pg}: id repetido`);
  for (const [, , alvo] of html.matchAll(/(href|src)="([^"]+)"/g)) {
    if (/^(https?:|tel:)/.test(alvo)) continue;
    const [arq, ancora] = alvo.split('#');
    const destino = arq ? join('dist', dirname(pg), arq) : `dist/${pg}`;
    if (!(await existe(destino))) { falhas.push(`${pg}: link quebrado ${alvo}`); continue; }
    if (ancora) ok((await readFile(destino, 'utf8')).includes(`id="${ancora}"`), `${pg}: âncora ${alvo}`);
    else certos++;
  }
  const fora = [...html.matchAll(/(?:src|href)="(https?:\/\/[^/"]+)/g)].map((x) => x[1]).filter((d) => !f.siteUrl.startsWith(d) && !/wa\.me|google\.com|www\.instagram\.com/.test(d));
  ok(!fora.length, `${pg}: domínio externo ${fora}`);
}
// cozinha compartilhada só na fala da hóspede; travessão nem nos arquivos de texto
for (const i of ['pt', 'es', 'en']) {
  const { avaliacoes, ...resto } = json[i];
  ok(!/cozinha|cocina|kitchen/i.test(JSON.stringify(resto)), `cozinha fora da avaliação: ${i}`);
  ok(avaliacoes.falas.length === 3, `avaliações: ${i}`);
}
const robots = await readFile('dist/robots.txt', 'utf8');
ok(!/Disallow: \/|Sitemap/.test(robots) && !(await existe('dist/sitemap.xml')), 'robots da demonstração');

const kb = async (p) => gzipSync(await readFile(`dist/${p}`)).length / 1024;
const topo = (await Promise.all(['cacho-0', 'cacho-1', 'cacho-2', 'cacho-3', 'cacho-4', 'cacho-5', 'caule-topo', 'caule-canto', 'fachada', 'fachada-baixa', 'calcada'].map((n) => kb(`img/${n}.svg`)))).reduce((a, b) => a + b);
const css = await kb('css/site.css');
const js = await kb('js/site.js');
ok(topo <= 35, `SVG do topo com ${topo.toFixed(1)} KB (limite 35)`);
ok(css <= 12, `CSS com ${css.toFixed(1)} KB`);
ok(js <= 15, `JS com ${js.toFixed(1)} KB`);
for (const i of ['pt', 'es', 'en']) ok(await existe(`dist/og-${i}.jpg`), `sem og-${i}.jpg: rode npm run og`);
console.log(`topo ${topo.toFixed(1)} KB | css ${css.toFixed(1)} KB | js ${js.toFixed(1)} KB (gzip)`);
console.log(`${certos} conferências certas, ${falhas.length} falhas`);
falhas.forEach((x) => console.log(' x', x));
process.exit(falhas.length ? 1 : 0);
