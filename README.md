# Site — Soluna IA (jeffersonthales.com)

Funil de vendas da Soluna IA para criação de sites e agentes de IA: uma home pensada para levar o visitante ao WhatsApp e uma página de contato. HTML, CSS e JavaScript puros, sem etapa de build nem dependências: o que está nesta pasta é exatamente o que vai para o ar.

## Estrutura

```
site/
├─ index.html                     # home (funil): hero, problema, serviços, agentes de IA, portfólio, cases,
│                                 # diferenciais, processo, incluso, preços, quem está por trás, dúvidas e formulário
├─ criacao-de-sites/ · loja-virtual/ · agente-de-ia-whatsapp/   # páginas de serviço, geradas por ferramentas/gerar-servicos.mjs
│                                 # (na pasta do projeto, fora do repositório): edite o texto lá e rode de novo
├─ contato/index.html             # página de contato (/contato/): WhatsApp, atalhos por serviço, formulário e canais
├─ politica-de-privacidade.html   # exigida pela LGPD (revisar o texto modelo)
├─ 404.html                       # página de erro
├─ robots.txt · sitemap.xml
└─ assets/
   ├─ css/styles.css              # base, animações, estados de hover e regras de celular
   ├─ js/main.js                  # animações de rolagem, portfólio, formulário (roda nas duas páginas)
   ├─ fonts/                      # Sora (títulos) e Inter (texto), hospedadas no site
   └─ img/                        # foto, prints do portfólio, favicon e imagem de compartilhamento
```

## Identidade visual (Soluna IA)

| Uso | Valor |
| --- | --- |
| Degradê da marca (botões, ícones) | `#7c4dff` → `#3d6bf5` (logo: `#7c4dff` → `#4d7cff`) |
| Fundo escuro · cards | `#110e2c` · `#1a1640` |
| Fundo claro (seção Serviços) | `#f4f3fa` |
| Destaques em texto sobre o escuro | `#a98bff` (rótulos) e degradê `#b49cff` → `#86a8ff` (títulos) |
| Sol da logo · acento de sucesso | `#ffb547` → `#ff7a45` · `#2bd0a8` |
| Fontes | Sora (títulos) e Inter (texto) |

A logo fica num `<symbol id="soluna-mark">` no começo de cada página e é usada com `<svg><use href="#soluna-mark"></use></svg>`.

## Preços exibidos

Foco local em **João Pessoa - PB** (home, contato e criação de sites); loja virtual e agente de IA miram o Brasil todo.

Sites a partir de **R$ 1.000** · Loja virtual a partir de **R$ 2.000** · Agentes de IA a partir de **R$ 1.500 + mensalidade**. Aparecem na home (seção Preços, faixa dos agentes, dúvidas e dados do Google), na página de contato e na imagem de compartilhamento.

## Ver no computador

Na pasta do projeto (um nível acima de `site/`):

```bash
node ferramentas/servidor-local.mjs site 4321
```

Depois abra http://localhost:4321 (a página de contato fica em http://localhost:4321/contato/).

## Publicar

O site roda na VPS Hostinger como projeto Docker `jeffersonthales-site` (`docker-compose.yml`). Ao iniciar, o contêiner baixa este repositório (`deploy/start.sh`). Para publicar uma mudança: `git push` e reiniciar o projeto no Docker Manager do hPanel. CSS e JS têm a versão no endereço (`?v=...`): ao editar, troque a versão nas três páginas.

## Configurações (topo de `assets/js/main.js`)

| Opção | O que faz |
| --- | --- |
| `whatsapp` | Número usado nos links gerados pelo JavaScript (formulário). Os links fixos no HTML usam o mesmo número. |
| `formEndpoint` | Vazio: o formulário abre o WhatsApp com o pedido preenchido. Com uma URL (Formspree, Web3Forms…), o pedido é enviado por e-mail e aparece "Recebi seu pedido". |

## Pendências

- [ ] **Depoimentos**: a seção saiu do HTML em 24/12/2026 porque só tinha textos de exemplo. O modelo está no histórico do Git (commit `30f3aa2`, `index.html`); volte com depoimentos reais.
- [ ] **Cases**: mostram objetivo, solução e entregas. Para voltar a exibir resultados em números ou frases, use dados reais autorizados pelos clientes.
- [ ] **Política de Privacidade**: revisar o texto modelo.
- [ ] **Google**: criar o GA4 e medir cliques no WhatsApp.
