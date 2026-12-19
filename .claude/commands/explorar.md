---
description: Investiga um problema ou ideia no BGM sem escrever código — termina com um diagnóstico e uma recomendação
---

# Explorar

Primeira fase do ciclo. O objetivo é **entender**, não resolver.

Assunto:

<assunto>
$ARGUMENTS
</assunto>

Se o assunto vier vazio, pergunte ao humano o que investigar e pare por aí.

## Regra dura

**Não edite nenhum arquivo nesta fase.** Nem código, nem documentação, nem
arquivo de plano. Se a vontade de corrigir aparecer no meio do caminho, anote
no diagnóstico e siga investigando. A correção vem depois, no plan mode.

## Como investigar

Comece pelo que já está escrito antes de ler código:

- `README.md` — planilha modelo, estrutura de `src/`, publicação
- `apps-script/README.md` — instalação do script e o que a planilha precisa ter
- `BACKLOG.md` — pendências já conhecidas, cada uma com o gatilho de "quando fazer"

Depois vá ao código: as regras ficam em `src/regras.ts`, a leitura e a gravação
da planilha em `src/dados.ts` e `apps-script/Code.gs`, as telas em `src/telas/`.
Para varredura ampla — "onde isso é tratado", "que padrões existem para X" —
delegue ao subagente `Explore`, que devolve a conclusão sem despejar arquivo no
seu contexto. Leia você mesmo os poucos arquivos que realmente importam.

Se for bug, **reproduza antes de explicar**. Um teste que falha no `npm test`,
um passo na UI com `npm run dev` (sem planilha conectada o app abre com dados de
exemplo), ou o relatório técnico que o próprio app gera num erro (`detalhe`, de
`src/diagnostico.ts`, com stack e contexto). Causa raiz sem reprodução é palpite.

## O que o diagnóstico precisa responder

1. **Por quê** — que problema real isso resolve, para quem cuida dos jogos
2. **O que existe hoje** — arquivos, padrões e decisões que já tratam do tema
3. **Restrições** — o que o repo não deixa fazer:
   - nomes das abas e ordem das colunas da planilha são contrato com o `Code.gs`
   - o Apps Script é republicado à mão, então o app novo pode falar com um script velho
   - o site é público: nada do acervo real, nem a chave e o endereço da planilha, vai para o repositório
   - datas são texto ISO `AAAA-MM-DD` no fuso local; celular primeiro; só português do Brasil
4. **Caminhos possíveis** — dois ou três, com o custo e o risco de cada um
5. **Recomendação** — qual você escolheria e por quê. Uma só.
6. **Dúvidas abertas** — o que só o humano pode decidir

Se a ideia mexe na planilha ou no Apps Script, diga se algum item do
`BACKLOG.md` tem o gatilho "quando mexer no back-end" e entra junto.

Não prepare os seis itens quando o assunto não pede. Ideia pequena merece
diagnóstico pequeno.

## Ao terminar

Apresente o diagnóstico na conversa e pare. Nada de arquivo.

Termine dizendo ao humano que o próximo passo é o **plan mode** — `shift+tab`
duas vezes — onde o plano é montado e aprovado antes de qualquer edição. Se ele
aprovar o plano, o trabalho começa; ao final, `/fechar` fecha.
