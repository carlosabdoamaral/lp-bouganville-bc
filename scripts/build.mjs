// Gerador estático: um modelo HTML + um JSON por idioma -> dist/. Uso: npm run build
// CANAL=telefone e MODO=producao testam as outras versões sem mexer em content/fatos.json (use SAIDA=pasta).
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { DESENHOS, favicone, simboloBractea } from './desenhos.mjs';
import { cabecalho, menuEBarra, rodape, paginaInicial, paginaPrivacidade, esc } from './secoes.mjs';

const SAIDA = process.env.SAIDA || 'dist';
const IDIOMAS = [
  { codigo: 'pt', lang: 'pt-BR', pasta: '', nome: 'Português', og: 'pt_BR' },
  { codigo: 'es', lang: 'es', pasta: 'es/', nome: 'Español', og: 'es_ES' },
  { codigo: 'en', lang: 'en', pasta: 'en/', nome: 'English', og: 'en_US' },
];
const lerJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const f = await lerJson('content/fatos.json');
if (process.env.CANAL) f.canalReserva.tipo = process.env.CANAL;
if (process.env.MODO) f.modo = process.env.MODO;
const demonstracao = f.modo !== 'producao';
const porTelefone = f.canalReserva.tipo === 'telefone';
const textos = Object.fromEntries(await Promise.all(IDIOMAS.map(async (i) => [i.codigo, await lerJson(`content/${i.codigo}.json`)])));

// Toda chave do português precisa existir nos outros idiomas, e vice-versa
const chaves = (o, p = '') =>
  o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => chaves(v, `${p}.${k}`)) : [p];
const opcionais = /\.traduzido$|^\.mensagem\.meses/;
const limpas = (o) => chaves(o).filter((c) => !opcionais.test(c));
for (const i of IDIOMAS.slice(1)) {
  const [a, b] = [limpas(textos.pt), limpas(textos[i.codigo])];
  const faltam = a.filter((c) => !b.includes(c));
  const sobram = b.filter((c) => !a.includes(c));
  if (faltam.length || sobram.length) throw new Error(`content/${i.codigo}.json: faltam [${faltam}] sobram [${sobram}]`);
}
const mescla = (a, b) => {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return b === undefined ? a : b;
  return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, mescla(a[k], b[k])]));
};

await rm(SAIDA, { recursive: true, force: true });
for (const p of ['img', 'css', 'js', 'fontes']) await mkdir(`${SAIDA}/${p}`, { recursive: true });
if (existsSync('public')) await cp('public', SAIDA, { recursive: true });
for (const [nome, desenha] of Object.entries(DESENHOS)) await writeFile(`${SAIDA}/img/${nome}.svg`, desenha());
await writeFile(`${SAIDA}/img/favicone.svg`, favicone());
await cp('node_modules/@fontsource/yeseva-one/files/yeseva-one-latin-400-normal.woff2', `${SAIDA}/fontes/yeseva.woff2`);
await cp('node_modules/@fontsource-variable/mulish/files/mulish-latin-wght-normal.woff2', `${SAIDA}/fontes/mulish.woff2`);

const css = (await Promise.all(['tokens', 'base', 'secoes'].map((n) => readFile(`src/css/${n}.css`, 'utf8')))).join('\n');
await writeFile(`${SAIDA}/css/site.css`, css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\n+/g, '\n'));
const js = (await Promise.all(['pedido', 'main'].map((n) => readFile(`src/js/${n}.js`, 'utf8')))).join('\n').replace(/^export /gm, '');
await writeFile(`${SAIDA}/js/site.js`, `(() => {\n${js.replace(/^\s*\/\/.*\n/gm, '')}})();\n`);

function jsonLd(t, url, lingua) {
  const camas = { casal: 'Double bed', casalGrande: 'Large double bed', beliche: 'Bunk bed' };
  return {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: f.nome,
    url,
    image: `${f.siteUrl}og-${lingua}.jpg`,
    telephone: f.telefone,
    sameAs: [f.instagram],
    address: { '@type': 'PostalAddress', streetAddress: `${f.endereco}, ${f.bairro}`, addressLocality: f.cidade, addressRegion: f.estado, postalCode: f.cep, addressCountry: 'BR' },
    geo: { '@type': 'GeoCoordinates', latitude: f.lat, longitude: f.lng },
    checkinTime: f.chegadaDe,
    checkoutTime: f.saidaAte,
    petsAllowed: false,
    amenityFeature: ['Free Wi-Fi', 'Private parking', 'Air conditioning'].map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
    containsPlace: f.suites.map((s) => ({
      '@type': 'HotelRoom',
      name: t.suites.lista[s.id].nome,
      bed: s.camas.map(([tipo, q]) => ({ '@type': 'BedDetails', typeOfBed: camas[tipo], numberOfBeds: q })),
      ...(s.maximo ? { occupancy: { '@type': 'QuantitativeValue', maxValue: s.maximo } } : {}),
    })),
  };
}

const modelo = await readFile('src/template.html', 'utf8');
const rotas = [];
for (const idioma of IDIOMAS) {
  const t = porTelefone ? mescla(textos[idioma.codigo], textos[idioma.codigo].telefone) : textos[idioma.codigo];
  for (const interna of [false, true]) {
    const caminhoDe = (i) => i.pasta + (interna ? textos[i.codigo].privacidade.rota : '');
    const rota = caminhoDe(idioma);
    const base = '../'.repeat(rota.split('/').length - 1) || './';
    const url = f.siteUrl + rota;
    // Links terminam em index.html para abrir também direto do disco
    const alvo = (r) => `${base}${r}index.html`;
    const ctx = {
      t, f, base, interna, demonstracao, porTelefone,
      home: interna ? alvo(idioma.pasta) : '',
      privacidade: alvo(idioma.pasta + t.privacidade.rota),
      idiomas: IDIOMAS.map((i) => ({ lang: i.lang, nome: i.nome, sigla: i.codigo.toUpperCase(), atual: i === idioma, href: alvo(caminhoDe(i)) })),
    };
    const meta = interna ? t.privacidade : t.meta;
    const valores = {
      t, base, url,
      lang: idioma.lang,
      ogLocale: idioma.og,
      title: meta.title,
      description: meta.description,
      og: `${f.siteUrl}og-${idioma.codigo}.jpg`,
      classe: interna ? 'interna' : 'inicial',
      robots: demonstracao ? '<meta name="robots" content="noindex, nofollow">' : '',
      hreflang: [...IDIOMAS.map((i) => [i.lang, caminhoDe(i)]), ['x-default', caminhoDe(IDIOMAS[0])]]
        .map(([l, r]) => `<link rel="alternate" hreflang="${l}" href="${f.siteUrl}${r}">`)
        .join('\n    '),
      jsonld: interna ? '' : `<script type="application/ld+json">${JSON.stringify(jsonLd(t, url, idioma.codigo)).replace(/</g, '\\u003c')}</script>`,
      simbolos: `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${simboloBractea()}${simboloBractea('bg', 0.15)}</defs></svg>`,
      cabecalho: cabecalho(ctx),
      conteudo: interna ? paginaPrivacidade(ctx) : paginaInicial(ctx),
      rodape: rodape(ctx),
      depois: menuEBarra(ctx),
      dados: JSON.stringify(
        interna || porTelefone
          ? {}
          : {
              numero: f.canalReserva.numero, limites: Object.fromEntries(f.suites.map((s) => [s.id, s.avisoAcimaDe])), lotacao: t.datas.lotacao, mensagem: t.mensagem, erros: t.datas.erros,
              idade: t.datas.idade, idadeEscolha: t.datas.idadeEscolha, menosDeUm: t.datas.menosDeUm, ano: t.datas.ano, anos: t.datas.anos,
            },
      ).replace(/</g, '\\u003c'),
    };
    const html = modelo
      .replace(/\{\{\{?\s*([\w.]+)\s*\}?\}\}/g, (marca, caminho) => {
        const v = caminho.split('.').reduce((o, k) => o?.[k], valores);
        if (v === undefined) throw new Error(`Marcador sem valor: ${caminho} (${idioma.codigo})`);
        return marca.startsWith('{{{') ? v : esc(v);
      })
      // palavras com hífen não quebram no meio (só no corpo da página, fora dos dados)
      .replace(/(<main[\s\S]*<\/main>)/, (corpo) => corpo.replace(/>([^<]*)</g, (_, x) => `>${x.replace(/Wi-Fi|1 km|Booking\.com/g, '<span class="junto">$&</span>')}<`))
      // quem usa leitor de tela sabe que o link abre outra aba
      .replace(/(<a\b[^>]*target="_blank"[^>]*>)([\s\S]*?)<\/a>/g, (_, a, miolo) => `${a}${miolo}<span class="sr"> ${esc(t.ui.novaAba)}</span></a>`);
    await mkdir(`${SAIDA}/${rota}`, { recursive: true });
    await writeFile(`${SAIDA}/${rota}index.html`, html);
    rotas.push(url);
    console.log(`ok ${SAIDA}/${rota}index.html`);
  }
}
// Rastreio liberado também na demonstração: sem ler a página, o buscador não vê o noindex
await writeFile(`${SAIDA}/robots.txt`, demonstracao ? 'User-agent: *\nAllow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${f.siteUrl}sitemap.xml\n`);
if (!demonstracao)
  await writeFile(`${SAIDA}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rotas.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
