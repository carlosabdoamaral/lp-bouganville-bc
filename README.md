# Bouganville Guest House BC

Site de uma página em português, espanhol e inglês, gerado por Node sem framework. Está em modo de demonstração: `noindex` e aviso de prévia.

| Comando | O que faz |
|---|---|
| `npm install` | instala as dependências de desenvolvimento |
| `npm run dev` | gera e abre em http://localhost:4173 (`PORTA=4183` muda a porta) |
| `npm run build` | gera `dist/`; falha se faltar chave em um idioma |
| `npm test` | regras de datas, idades, lotação, mensagem e link |
| `npm run verificar` | textos proibidos, links, JSON-LD, pesos |
| `npm run navegador` | aceite no Chrome: larguras, flores longe do texto, menu, formulário, teclado, axe |
| `npm run og` | refaz as imagens de compartilhamento (rode `build` antes e depois) |

## Onde mudar

| O quê | Onde |
|---|---|
| Telefone, endereço, domínio, coordenadas, Instagram | `content/fatos.json` |
| Trocar o desenho pela foto | `foto` de cada suíte e `fotoSala`; arquivo em `public/` (12:7, 6:7 e 3:2, WebP ou JPG) |
| WhatsApp ou só telefone | `canalReserva.tipo`: `whatsapp` ou `telefone` |
| Sair da demonstração | `modo`: `producao` (tira `noindex` e avisos, cria o sitemap) |
| Textos | `content/pt.json`, `es.json`, `en.json` |
| Desenhos e caminho da trepadeira | `scripts/desenhos.mjs`, com semente fixa |
| Cores, tempos, medidas | `src/css/tokens.css` |

Ver as outras versões sem mudar arquivos: `CANAL=telefone SAIDA=.teste-tel npm run build`.

## Decisões

| Item | Escolha |
|---|---|
| Ideia | A casa vinho da Rua 2850: a fachada é a página |
| Forma da marca | a bráctea da buganvília |
| Movimento assinatura | a trepadeira floresce na abertura e cresce com a rolagem, só com CSS |
| Flores em cachos | cada cacho é uma imagem única: muitas flores com poucos elementos animados (até 39 no topo do computador e 12 no do celular) |
| Sem suporte a `animation-timeline`, ou com movimento reduzido | tudo já aparece florido |
| Passos 2 e 3 de "Como reservar" | escritos como orientação, porque o processo da casa não foi confirmado |
