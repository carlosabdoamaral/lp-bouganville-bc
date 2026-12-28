// Monta o HTML de cada seção a partir dos textos (content/<idioma>.json) e dos fatos.
import { ramo, TONS } from './desenhos.mjs';

export const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const externo = 'target="_blank" rel="noopener"';
const figura = (base, nome, classe, { w, h, preguica = true, alt = '' } = {}) =>
  `<img class="${classe}" src="${base}img/${nome}.svg" width="${w}" height="${h}" alt="${esc(alt)}"${preguica ? ' loading="lazy"' : ''} decoding="async">`;
// Com foto autorizada em content/fatos.json, ela entra no lugar do desenho
const fotoOuDesenho = (base, foto, desenho, op) =>
  foto ? `<img class="quadro foto" src="${base}${esc(foto)}" width="${op.w}" height="${op.h}" alt="${esc(op.alt)}" loading="lazy" decoding="async">` : figura(base, desenho, 'quadro', op);

/* A trepadeira: caule em imagem e cachos soltos, para cada um abrir na sua vez */
function trepadeira(base, nome, preguica = true) {
  const { w, h, cachos } = ramo(nome);
  const v = (x) => Number(x.toFixed(1));
  return `<div class="ramo ramo--${nome}" aria-hidden="true">${figura(base, `caule-${nome}`, 'ramo__caule', { w, h, preguica })}${cachos
    .map((c) => `<i class="cacho c${c.v}${c.haste === 2 ? ' haste-2' : ''}" style="left:${v(c.x)}%;top:${v(c.y)}%;width:${v(c.k)}%;--g:${Math.round(c.g)}deg;--t:${c.t.toFixed(2)}"></i>`)
    .join('')}</div>`;
}
const bractea = (classe, estilo = '', simbolo = 'b') =>
  `<svg class="${classe}" viewBox="-19 -48.5 38 50" aria-hidden="true"${estilo ? ` style="${estilo}"` : ''}><use href="#${simbolo}"/></svg>`;

export function idiomas(ctx) {
  return `<ul class="idiomas" aria-label="${esc(ctx.t.ui.idiomas)}">${ctx.idiomas
    .map((i) => `<li><a href="${i.href}" hreflang="${i.lang}" lang="${i.lang}" data-idioma aria-label="${i.sigla}, ${i.nome}"${i.atual ? ' aria-current="page"' : ''}>${i.sigla}</a></li>`)
    .join('')}</ul>`;
}
const linksNav = (ctx, mapa) => ctx.t.nav.map(([id, nome], i) => mapa(`${ctx.home}#${id}`, esc(nome), i)).join('');
const acao = (ctx) => (ctx.porTelefone ? `tel:${ctx.f.telefone}` : `${ctx.home}#datas`);

export function cabecalho(ctx) {
  const { t } = ctx;
  return `<header class="topo${ctx.interna ? ' topo--fixo' : ''}">
      <a class="topo__nome" href="${ctx.home || '#inicio'}" aria-label="${esc(t.ui.inicio)}">Bouganville <small>Guest House BC</small></a>
      <nav class="topo__nav" aria-label="${esc(t.ui.navegacao)}"><ul>${linksNav(ctx, (h, n) => `<li><a href="${h}">${n}</a></li>`)}</ul></nav>
      ${idiomas(ctx)}
      <a class="botao botao--claro topo__acao" href="${acao(ctx)}">${esc(t.cta)}</a>
      <button class="botao-menu" type="button" data-abre-menu aria-expanded="false" aria-controls="menu" aria-label="${esc(t.ui.abrirMenu)}"><i></i><i></i></button>
    </header>`;
}

export function menuEBarra(ctx) {
  const { t } = ctx;
  return `<div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="${esc(t.ui.menu)}">
      <button class="menu__fechar" type="button">${esc(t.ui.fechar)}</button>
      <ul class="menu__lista">${linksNav(ctx, (h, n, i) => `<li style="--i:${i}"><a href="${h}">${n}</a></li>`)}</ul>
      <div class="menu__pe">
        <a class="botao botao--claro" href="${acao(ctx)}">${esc(t.cta)}</a>
        <a class="link" href="tel:${ctx.f.telefone}">${esc(t.telefoneTexto)}</a>
      </div>
      <div class="menu__flor" aria-hidden="true">${[0, 120, 240].map((g, i) => bractea('', `--g:${g}deg;--i:${i};color:${TONS[i + 1]}`)).join('')}</div>
    </div>${ctx.interna ? '' : `
    <div class="barra-movel"><a class="botao" href="${acao(ctx)}">${esc(t.cta)}</a></div>`}`;
}

export function rodape(ctx) {
  const { t, f } = ctx;
  return `<footer class="rodape">
      ${trepadeira(ctx.base, 'rodape')}
      <div class="rodape__miolo">
        <p class="rodape__nome">${esc(f.nome)}</p>
        <p class="rodape__frase" lang="pt-BR">${esc(t.rodape.frase)}</p>
        <div class="rodape__colunas">
          <div>
            <address>${t.rodape.endereco.map(esc).join('<br>')}</address>
            <a class="link" href="tel:${f.telefone}">${esc(t.telefoneTexto)}</a>
          </div>
          <ul class="rodape__nav">${linksNav(ctx, (h, n) => `<li><a class="link" href="${h}">${n}</a></li>`)}<li><a class="link" href="${f.instagram}" ${externo}>Instagram</a></li><li><a class="link" href="${ctx.privacidade}">${esc(t.rodape.privacidade)}</a></li></ul>
        </div>
        ${idiomas(ctx)}
        ${ctx.demonstracao ? `<p class="rodape__aviso" id="aviso">${esc(t.rodape.demonstracao)}</p>` : ''}
      </div>
    </footer>`;
}

// Brácteas que se soltam do topo e pousam na calçada conforme a página desce
const SOLTAS = [[64, 3, 30, 1, 205], [69, 40, -140, 0.8, 100], [75, 12, 75, 1.1, 260], [81, 48, -60, 0.72, 40], [88, 6, 160, 0.95, 310], [94, 36, -20, 0.85, 150]];
function hero(ctx) {
  const { t, base } = ctx;
  const op = (w, h) => ({ w, h, preguica: false });
  return `<section class="hero" id="inicio" aria-labelledby="titulo-inicio">
        <div class="cena" aria-hidden="true">
          ${figura(base, 'calcada', 'cena__calcada', op(1600, 117))}
          <div class="cena__casa">${figura(base, 'fachada', 'cena__fachada', op(800, 900))}${trepadeira(base, 'topo', false)}</div>
        </div>
        <div class="hero__texto">
          <h1 id="titulo-inicio" style="--maior:${Math.max(...t.hero.titulo.map((l) => l.length))}">${t.hero.titulo.map((l) => `<span>${esc(l)}</span>`).join(' ')}</h1>
          <p class="hero__abertura">${esc(t.hero.abertura)}</p>
          <div class="hero__acoes">
            <a class="botao botao--claro" href="${acao(ctx)}" data-botao-topo>${esc(t.cta)}</a>
            <a class="link" href="#suites">${esc(t.hero.link)}</a>
          </div>
          <p class="hero__prova"><strong>${esc(t.hero.nota)}</strong> <span>${esc(t.hero.notaTexto)}</span></p>
          <p class="hero__previa">${ctx.demonstracao ? `<a href="#aviso">${esc(t.ui.previa)}</a> ` : ''}<span>${esc(t.ui.ilustrativo)}</span></p>
        </div>
        <div class="frente" aria-hidden="true">${figura(base, 'fachada-baixa', 'frente__casa', op(600, 330))}</div>
        ${trepadeira(base, 'canto', false)}
        <div class="soltas" aria-hidden="true">${SOLTAS.map(([x, y, g, k, de], i) => bractea('solta', `left:${x}%;top:${y}%;--g:${g}deg;--de:${de}deg;--k:${k};--i:${i};color:${TONS[(i + 1) % 5]}`)).join('')}</div>
      </section>`;
}

function suites(ctx) {
  const { t, f, base } = ctx;
  const s = t.suites;
  const medidas = { suite: [1200, 700], standard: [600, 700] };
  return `<section class="suites" id="suites" aria-labelledby="titulo-suites">
        ${trepadeira(base, 'passagem')}
        <h2 id="titulo-suites" data-revela>${esc(s.titulo)}</h2>
        <div class="suites__par">${f.suites
          .map((q) => {
            const x = s.lista[q.id];
            const [w, h] = medidas[q.id];
            return `
          <article class="suite suite--${q.id}">
            <div class="janela" data-janela>
              <div class="janela__vao">${fotoOuDesenho(base, q.foto, q.desenho, { w, h, alt: x.alt })}<i class="cortina cortina--e"></i><i class="cortina cortina--d"></i></div>
            </div>
            <div class="suite__texto">
              <h3>${esc(x.nome)}</h3>
              <p>${esc(x.texto)}</p>
              <a class="botao" href="${ctx.porTelefone ? acao(ctx) : '#datas'}" data-escolhe="${q.id}" aria-label="${esc(`${s.botao}: ${x.nome}`)}">${esc(s.botao)}</a>
            </div>
          </article>`;
          })
          .join('')}
        </div>
        <div class="suites__pe">
          <p>${esc(s.comum)}</p>
          <p>${esc(s.nota)}</p>
          ${f.suites.some((q) => !q.foto) ? `<p class="legenda">${esc(s.legenda)}</p>` : ''}
        </div>
      </section>`;
}

const estrelas = [[64, 24, 2.4], [54, 72, 1.6], [78, 14, 1.8], [57, 46, 2.2], [93, 30, 1.6], [36, 84, 2]];
const CEUS = [
  '<circle cx="50" cy="104" r="46"/>',
  `<path d="M58 22A30 30 0 1 0 82 70A25 25 0 0 1 58 22Z"/>`,
  '<circle cx="50" cy="104" r="34"/>',
  '<circle cx="50" cy="52" r="26"/>',
];
function casa(ctx) {
  const { t, f, base } = ctx;
  const c = t.casa;
  return `<section class="casa" id="casa" aria-labelledby="titulo-casa">
        <div class="casa__texto" data-revela>
          <h2 id="titulo-casa">${esc(c.titulo)}</h2>
          <p>${esc(c.texto)}</p>
          <p>${esc(c.regras)}</p>
        </div>
        <figure class="casa__sala">
          <div class="casa__quadro">${fotoOuDesenho(base, f.fotoSala, 'sala', { w: 1200, h: 800, alt: c.alt })}</div>
          ${f.fotoSala ? '' : `<figcaption class="legenda">${esc(t.ui.ilustrativo)}</figcaption>`}
        </figure>
        <ol class="dia">${c.dia
          .map(([h, x], i) => `<li class="dia__${i}"><svg viewBox="0 0 100 100" aria-hidden="true">${CEUS[i]}</svg>${i === 1 ? `<span class="dia__estrelas" aria-hidden="true">${estrelas.map(([a, b, r]) => `<i style="left:${a}%;top:${b}%;width:${r * 2}px;height:${r * 2}px"></i>`).join('')}</span>` : ''}<strong>${esc(h)}</strong> <span>${esc(x)}</span></li>`)
          .join('')}</ol>
      </section>`;
}

function avaliacoes(ctx) {
  const a = ctx.t.avaliacoes;
  return `<section class="avaliacoes" id="avaliacoes" aria-labelledby="titulo-avaliacoes">
        <div class="avaliacoes__cabeca" data-revela>
          <h2 id="titulo-avaliacoes">${esc(a.titulo)}</h2>
          <p>${esc(a.apoio)}</p>
        </div>
        ${a.falas
          .map(
            (x, i) => `
        <figure class="fala fala--${i}" data-revela>
          <blockquote lang="pt-BR"><p>“${esc(x.texto).replace(' ,', '\u00a0,')}”</p></blockquote>
          ${x.traduzido ? `<p class="fala__traducao"><span>${esc(a.traducao)}:</span> “${esc(x.traduzido)}”</p>` : ''}
          <figcaption>${esc(x.quem)}</figcaption>
        </figure>`,
          )
          .join('')}
      </section>`;
}

function reservar(ctx) {
  const r = ctx.t.reservar;
  return `<section class="reservar" id="reservar" aria-labelledby="titulo-reservar">
        <h2 id="titulo-reservar" data-revela>${esc(r.titulo)}</h2>
        <div class="trilha"><div class="reservar__galho" aria-hidden="true">${figura(ctx.base, 'galho', '', { w: 1320, h: 120 })}</div>
        <ol class="passos">${r.passos
          .map(([h, x], i) => `<li style="--i:${i}"><span class="passos__n" aria-hidden="true">${bractea('', `color:${TONS[[2, 1, 3][i]]}`, 'bg').replace('<use', '<use transform="rotate(180 0 -23.5)"')}<b>${i + 1}</b></span><h3>${esc(h)}</h3><p>${esc(x)}</p></li>`)
          .join('')}</ol></div>
      </section>`;
}

const opcoes = (de, ate, padrao) =>
  Array.from({ length: ate - de + 1 }, (_, i) => `<option${i + de === padrao ? ' selected' : ''}>${i + de}</option>`).join('');
const CAMAS = {
  suite: '<path d="M3 34V13M3 28H37V34M3 22H37V28M9 22V17H18V22M22 22V17H31V22"/><path d="M47 34V6M75 34V6M47 14H75M47 28H75M51 14V10H58M51 28V24H58"/>',
  standard: '<path d="M14 34V8H64V34M14 28H64M14 21H64M21 21V14H36V21M42 21V14H57V21"/>',
};

function datas(ctx) {
  const { t, f } = ctx;
  const d = t.datas;
  const ligar = `<p class="datas__ligar">${ctx.porTelefone ? '' : `${esc(d.ligar)} `}<a class="link" href="tel:${f.telefone}">${esc(t.telefoneTexto)}</a></p>`;
  const intro = `<div class="datas__intro">
          <h2 id="titulo-datas">${esc(d.titulo)}</h2>
          <p>${esc(d.texto)}</p>
          ${ligar}
          ${figura(ctx.base, 'mala', 'datas__mala', { w: 420, h: 300 })}
        </div>`;
  if (ctx.porTelefone) return `<section class="datas datas--telefone" id="datas" aria-labelledby="titulo-datas">${intro}</section>`;
  const semJs = `https://wa.me/${f.canalReserva.numero}?text=${encodeURIComponent(`${t.mensagem.inicio}\n${t.mensagem.fim}`)}`;
  return `<section class="datas" id="datas" aria-labelledby="titulo-datas">
        ${intro}
        <form class="pedido so-js" data-pedido novalidate>
          <fieldset class="tipos">
            <legend>${esc(d.suite)}</legend>
            <div>${f.suites
              .map(({ id }, i) => {
                const [nome, camas] = d.opcoes[id];
                return `<label><input type="radio" name="suite" value="${id}" data-nome="${esc(`${nome}, ${camas}`)}"${i ? '' : ' checked'}><span><svg viewBox="0 0 78 38" aria-hidden="true">${CAMAS[id]}</svg><b>${esc(nome)}</b><small>${esc(camas)}</small></span></label>`;
              })
              .join('')}</div>
          </fieldset>
          <div class="campo"><label for="chegada">${esc(d.chegada)}</label><input type="date" id="chegada" name="chegada" required aria-describedby="erro-chegada"><p class="erro" id="erro-chegada" role="alert"></p></div>
          <div class="campo"><label for="saida">${esc(d.saida)}</label><input type="date" id="saida" name="saida" required aria-describedby="erro-saida"><p class="erro" id="erro-saida" role="alert"></p></div>
          <div class="campo"><label for="adultos">${esc(d.adultos)}</label><select id="adultos" name="adultos">${opcoes(1, 4, 2)}</select></div>
          <div class="campo"><label for="criancas">${esc(d.criancas)}</label><select id="criancas" name="criancas">${opcoes(0, 3, 0)}</select></div>
          <div class="idades" data-idades hidden></div>
          <p class="erro largo" id="erro-idades" role="alert"></p>
          <p class="lotacao largo" data-lotacao role="status"></p>
          <label class="carro largo"><input type="checkbox" name="carro"><span>${esc(d.carro)}</span></label>
          <div class="campo largo"><label for="nota">${esc(d.nota)}</label><textarea id="nota" name="nota" rows="2" maxlength="300"></textarea></div>
          <button class="botao largo" type="submit">${esc(d.botao)}</button>
          <p class="legenda largo">${esc(d.ajuda)}</p>
          <p class="pedido__aberto largo" data-aberto role="status" hidden>${esc(d.aberto)} <a ${externo} href="${semJs}">${esc(d.abertoLink)}</a></p>
        </form>
        <div class="pedido sem-js">
          <a class="botao" ${externo} href="${semJs}">${esc(d.botao)}</a>
          <p class="legenda">${esc(d.ajuda)}</p>
        </div>
      </section>`;
}

function chegar(ctx) {
  const { t, f, base } = ctx;
  const c = t.chegar;
  return `<section class="chegar" id="chegar" aria-labelledby="titulo-chegar">
        <div class="chegar__cena" data-mapa="${esc(f.mapa)}" data-nome-mapa="${esc(c.mapaTitulo)}">${figura(base, 'casa-inteira', 'quadro', { w: 1800, h: 675, alt: c.alt })}</div>
        <p class="placa" aria-hidden="true"><b>Rua 2850</b><span>Centro</span></p>
        <div class="chegar__texto">
          <p class="legenda chegar__legenda">${esc(t.ui.ilustrativo)}</p>
          <h2 id="titulo-chegar">${esc(c.titulo)}</h2>
          <p class="chegar__onde">${esc(c.texto)}</p>
          <div class="chegar__acoes">
            <a class="botao" ${externo} href="${esc(f.rota)}">${esc(c.rota)}</a>
            <div class="mapa-acao so-js">
              <button class="link" type="button" data-carrega-mapa>${esc(c.mapa)}</button>
              <p class="legenda">${esc(c.aviso)}</p>
            </div>
          </div>
        </div>
      </section>`;
}

function perguntas(ctx) {
  const q = ctx.t.perguntas;
  return `<section class="perguntas" id="perguntas" aria-labelledby="titulo-perguntas">
        <h2 id="titulo-perguntas" data-revela>${esc(q.titulo)}</h2>
        <div>${q.lista.map(([a, r], i) => `<details${i ? '' : ' open'}><summary>${esc(a)}</summary><p>${esc(r)}</p></details>`).join('\n        ')}</div>
      </section>`;
}

export const paginaInicial = (ctx) =>
  [hero, suites, casa, avaliacoes, reservar, datas, chegar, perguntas].map((s) => `      ${s(ctx)}`).join('\n');

export function paginaPrivacidade(ctx) {
  const x = ctx.t.privacidade;
  return `      <article class="privacidade">
        <h1>${esc(x.titulo)}</h1>
        <p class="privacidade__abertura">${esc(x.abertura)}</p>
        ${x.blocos.map(([h, y]) => `<h2>${esc(h)}</h2>\n        <p>${esc(y)}</p>`).join('\n        ')}
        <a class="link" href="${ctx.home}">${esc(x.voltar)}</a>
      </article>`;
}
