// Regras do pedido de datas, sem tocar na página: é o que os testes conferem.

// Hoje em Balneário Camboriú, no formato do input (aaaa-mm-dd)
export function hojeNaCasa(agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

export function somaDias(iso, dias) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function formataData(iso, meses) {
  const [a, m, d] = iso.split('-');
  return meses ? `${Number(d)} ${meses[m - 1]} ${a}` : `${d}/${m}/${a}`;
}

// ids dos erros, na ordem dos campos
export function valida(p, hoje) {
  const erros = {};
  if (!p.chegada) erros.chegada = 'chegada';
  else if (p.chegada < hoje) erros.chegada = 'passada';
  if (!p.saida) erros.saida = 'saida';
  else if (p.chegada && p.saida <= p.chegada) erros.saida = 'ordem';
  if (p.idades.length !== p.criancas || p.idades.some((i) => i === '')) erros.idades = 'idades';
  return erros;
}

export const passaDoLimite = (p, maximo) => Number(p.adultos) + Number(p.criancas) > maximo;

export function textoIdades(idades, m) {
  const bebes = idades.filter((i) => Number(i) === 0).map(() => m.menosDeUm);
  const anos = idades.filter((i) => Number(i) > 0).map(Number).sort((a, b) => a - b);
  const partes = [...bebes, ...anos.map(String)];
  if (anos.length) partes[partes.length - 1] += ` ${anos.every((i) => i === 1) ? m.ano : m.anos}`;
  return partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} ${m.e} ${partes.at(-1)}`;
}

// Linhas sem resposta não aparecem
export function montaMensagem(p, m) {
  const linha = (rotulo, valor) => (valor ? `${rotulo}: ${valor}` : '');
  const idades = p.idades.filter((i) => i !== '');
  const comIdades = p.criancas > 0 && idades.length === p.criancas ? ` (${textoIdades(idades, m)})` : '';
  return [
    m.inicio,
    linha(m.suite, p.suite),
    linha(m.chegada, p.chegada && formataData(p.chegada, m.meses)),
    linha(m.saida, p.saida && formataData(p.saida, m.meses)),
    linha(m.adultos, p.adultos),
    linha(m.criancas, p.criancas ? `${p.criancas}${comIdades}` : ''),
    linha(m.carro, p.carro ? m.sim : ''),
    linha(m.nota, (p.nota || '').replace(/\s+/g, ' ').trim()),
    m.fim,
  ]
    .filter(Boolean)
    .join('\n');
}

export const linkWhatsapp = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
