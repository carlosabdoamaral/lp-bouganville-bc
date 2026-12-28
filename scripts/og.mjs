// Imagem de compartilhamento (1200x630) de cada idioma, tirada do próprio site. Uso: npm run og
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { serve } from './dev.mjs';

const servidor = await serve('dist', 4183);
const navegador = await chromium.launch({ channel: 'chrome' });
await mkdir('public', { recursive: true });
for (const [codigo, pasta] of [['pt', ''], ['es', 'es/'], ['en', 'en/']]) {
  const p = await navegador.newPage({ viewport: { width: 1200, height: 700 }, reducedMotion: 'reduce' });
  await p.goto(`http://127.0.0.1:4183/${pasta}`);
  await p.addStyleTag({ content: '.topo,.soltas,.ramo--passagem,.hero__acoes,.hero__previa,.hero__prova,.hero__abertura{display:none!important}.hero{height:630px!important;min-height:0!important;padding:0 0 82px!important}.hero h1{font-size:70px!important}.hero__texto{padding-left:60px!important}.cena__casa{right:-60px!important}.hero__texto::before{content:"Bouganville Guest House BC";display:block;margin-bottom:22px;font:500 24px Mulish}' });
  await p.waitForTimeout(500);
  await p.screenshot({ path: `public/og-${codigo}.jpg`, type: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await p.close();
}
await navegador.close();
servidor.close();
