// Comportamento da página. Sem dependências. O build junta este arquivo ao pedido.js.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const dados = JSON.parse($('#dados').textContent);
const raiz = document.documentElement;

/* ── Revelação: cada peça entra uma vez ── */
const observador = new IntersectionObserver(
  (entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('visivel');
      observador.unobserve(e.target);
    }
  },
  { rootMargin: '0px 0px -10% 0px' },
);
$$('[data-revela], [data-janela]').forEach((el) => observador.observe(el));

/* ── Menu do celular: visibility em vez de hidden, aguenta toque rápido ── */
const menu = $('.menu');
const botaoMenu = $('[data-abre-menu]');
const fundo = $$('main, footer, .topo, .barra-movel, .pular');
function alternaMenu(aberto, devolveFoco = true) {
  menu.classList.toggle('aberto', aberto);
  botaoMenu.setAttribute('aria-expanded', String(aberto));
  fundo.forEach((el) => (el.inert = aberto));
  raiz.classList.toggle('travada', aberto);
  if (aberto) $('.menu__fechar', menu).focus({ preventScroll: true });
  else if (devolveFoco) botaoMenu.focus({ preventScroll: true });
}
botaoMenu.addEventListener('click', () => alternaMenu(true));
menu.addEventListener('click', (e) => {
  const alvo = e.target.closest('a, button');
  if (alvo) alternaMenu(false, alvo.matches('button'));
});
menu.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return alternaMenu(false);
  if (e.key !== 'Tab') return;
  const focaveis = $$('a[href], button', menu);
  const [primeiro, ultimo] = [focaveis[0], focaveis.at(-1)];
  if (e.shiftKey && document.activeElement === primeiro) {
    e.preventDefault();
    ultimo.focus();
  } else if (!e.shiftKey && document.activeElement === ultimo) {
    e.preventDefault();
    primeiro.focus();
  }
});
// Girou o aparelho ou abriu a janela: o menu do celular deixa de existir
matchMedia('(min-width: 900px)').addEventListener('change', (e) => {
  if (e.matches && menu.classList.contains('aberto')) alternaMenu(false, false);
});

/* ── Cabeçalho: solto sobre a parede; depois do topo, some ao descer e volta ao subir ── */
const topo = $('.topo');
const hero = $('.hero');
let ultimoY = scrollY;
let quadro = 0;
function atualizaTopo() {
  quadro = 0;
  const y = Math.max(0, scrollY);
  const desceu = y > ultimoY + 2;
  const subiu = y < ultimoY - 2;
  if (hero) {
    const solta = y < 12 ? true : y > hero.offsetHeight * 0.75 ? false : null;
    if (solta === true && topo.classList.contains('topo--barra')) {
      topo.classList.remove('topo--barra', 'topo--visivel');
      topo.classList.add('topo--voltou');
    }
    if (solta === false) topo.classList.add('topo--barra');
  }
  if (y < 120) topo.classList.remove('topo--oculto');
  else if (desceu) topo.classList.add('topo--oculto');
  else if (subiu) topo.classList.remove('topo--oculto');
  if (subiu && topo.classList.contains('topo--barra')) topo.classList.add('topo--visivel');
  if (desceu) topo.classList.remove('topo--visivel');
  if (desceu || subiu) ultimoY = y;
}
addEventListener('scroll', () => (quadro ||= requestAnimationFrame(atualizaTopo)), { passive: true });
atualizaTopo();

/* ── Idiomas: troca mantendo a seção que está na tela ── */
const secoes = $$('main > section[id]');
$$('[data-idioma]').forEach((a) => {
  const destino = a.getAttribute('href');
  a.addEventListener('click', () => {
    const atual = secoes.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.4).at(-1);
    a.href = atual && atual.id !== 'inicio' ? `${destino}#${atual.id}` : destino;
  });
});

/* ── Barra do celular: entra quando o botão do topo sai por cima, some no formulário ── */
const barra = $('.barra-movel');
const botaoTopo = $('[data-botao-topo]');
if (barra && botaoTopo) {
  let passou = false;
  let noPedido = false;
  const aplica = () => barra.classList.toggle('visivel', passou && !noPedido);
  new IntersectionObserver(([e]) => {
    passou = !e.isIntersecting && e.boundingClientRect.top < 0;
    aplica();
  }).observe(botaoTopo);
  new IntersectionObserver(([e]) => {
    noPedido = e.isIntersecting;
    aplica();
  }).observe($('#datas'));
}

/* ── Mapa: o iframe do Google só existe depois do toque ── */
$('[data-carrega-mapa]')?.addEventListener('click', (e) => {
  const quadroMapa = $('[data-mapa]');
  const iframe = document.createElement('iframe');
  iframe.src = quadroMapa.dataset.mapa;
  iframe.title = quadroMapa.dataset.nomeMapa;
  iframe.referrerPolicy = 'no-referrer-when-downgrade';
  iframe.allowFullscreen = true;
  quadroMapa.replaceChildren(iframe);
  quadroMapa.classList.add('com-mapa');
  e.currentTarget.closest('.mapa-acao').remove();
  iframe.focus({ preventScroll: true });
  if (quadroMapa.getBoundingClientRect().top < 0) quadroMapa.scrollIntoView({ block: 'center' });
});

/* ── Pedido de datas ── */
const form = $('[data-pedido]');
if (form) {
  const { mensagem: m, erros: textos, idade, idadeEscolha, menosDeUm, ano, anos } = dados;
  const campo = (nome) => form.elements[nome];
  const caixaIdades = $('[data-idades]', form);
  const lotacao = $('[data-lotacao]', form);
  const aberto = $('[data-aberto]', form);
  let jaTentou = false;

  const hoje = () => hojeNaCasa();
  campo('chegada').min = hoje();
  campo('saida').min = somaDias(hoje(), 1);

  const leIdades = () => $$('select', caixaIdades).map((s) => s.value);
  const le = () => ({
    suite: $('[name=suite]:checked', form)?.dataset.nome || '',
    chegada: campo('chegada').value,
    saida: campo('saida').value,
    adultos: campo('adultos').value,
    criancas: Number(campo('criancas').value),
    idades: leIdades(),
    carro: campo('carro').checked,
    nota: campo('nota').value,
  });

  function mostraErro(nome, chave) {
    const alvo = $(`#erro-${nome}`);
    const texto = chave ? textos[chave] : '';
    if (alvo.textContent !== texto) alvo.textContent = texto;
    const controles = nome === 'idades' ? $$('select', caixaIdades) : [campo(nome)];
    controles.forEach((c) => {
      const ruim = Boolean(chave) && (nome !== 'idades' || c.value === '');
      c.toggleAttribute('data-erro', ruim);
      if (ruim) c.setAttribute('aria-invalid', 'true');
      else c.removeAttribute('aria-invalid');
    });
  }
  function confere() {
    const erros = valida(le(), hoje());
    for (const nome of ['chegada', 'saida', 'idades']) mostraErro(nome, erros[nome]);
    return erros;
  }
  function atualiza() {
    const aviso = passaDoLimite(le(), dados.limites[campo('suite').value]) ? dados.lotacao[campo('suite').value] : '';
    if (lotacao.textContent !== aviso) lotacao.textContent = aviso;
    aberto.hidden = true;
  }
  function montaIdades() {
    const quantas = Number(campo('criancas').value);
    const antes = leIdades();
    caixaIdades.replaceChildren(
      ...Array.from({ length: quantas }, (_, i) => {
        const div = document.createElement('div');
        div.className = 'campo';
        const id = `idade-${i + 1}`;
        const rotulo = document.createElement('label');
        rotulo.htmlFor = id;
        rotulo.textContent = idade.replace('{n}', i + 1);
        const sel = document.createElement('select');
        sel.id = id;
        sel.setAttribute('aria-describedby', 'erro-idades');
        sel.add(new Option(idadeEscolha, ''));
        for (let a = 0; a <= 17; a++) sel.add(new Option(a === 0 ? menosDeUm : (a === 1 ? ano : anos).replace('{n}', a), a));
        sel.value = antes[i] ?? '';
        div.append(rotulo, sel);
        return div;
      }),
    );
    caixaIdades.hidden = quantas === 0;
    if (quantas === 0) mostraErro('idades', '');
  }

  form.addEventListener('change', (e) => {
    if (e.target.name === 'criancas') montaIdades();
    let avisoOrdem = false;
    if (e.target.name === 'chegada' && campo('chegada').value >= hoje()) {
      campo('saida').min = somaDias(campo('chegada').value, 1);
      if (campo('saida').value && campo('saida').value <= campo('chegada').value) {
        campo('saida').value = '';
        avisoOrdem = true;
      }
    }
    // ano pela metade (0002, 0020) é gente digitando: o aviso espera
    const digitando = e.target.type === 'date' && e.target.value && e.target.value < '1000';
    if (jaTentou && !digitando) confere();
    else if (e.target.name === 'saida') mostraErro('saida', '');
    if (avisoOrdem) mostraErro('saida', 'ordem');
    atualiza();
  });
  campo('nota').addEventListener('input', atualiza);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    jaTentou = true;
    if (Object.keys(confere()).length) {
      const primeiro = $('[data-erro]', form);
      primeiro.focus({ preventScroll: true });
      primeiro.scrollIntoView({ block: 'center' });
      return;
    }
    const link = linkWhatsapp(dados.numero, montaMensagem(le(), m));
    window.open(link, '_blank', 'noopener');
    $('a', aberto).href = link;
    aberto.hidden = false;
  });

  // "Consultar esta": marca a suíte e leva o foco para a chegada
  $$('[data-escolhe]').forEach((a) =>
    a.addEventListener('click', () => {
      const opcao = $(`[name=suite][value="${a.dataset.escolhe}"]`, form);
      if (!opcao) return;
      opcao.checked = true;
      atualiza();
      setTimeout(() => campo('chegada').focus({ preventScroll: true }), 0);
    }),
  );

  montaIdades();
  atualiza();
}

// Em conexão lenta, a rede de segurança já tirou a classe: volta, sem esconder o que a pessoa está lendo
if (!raiz.classList.contains('js')) {
  $$('[data-revela], [data-janela]').forEach((el) => el.classList.add('visivel'));
  raiz.classList.add('js');
}
window.siteNoAr = true;
