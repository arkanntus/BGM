---
description: Confere se o que foi para a main subiu no GitHub Pages e lista os passos manuais do back-end (Apps Script e planilha modelo)
---

# Publicar

Roda **depois do `/fechar`**. O push na `main` já dispara a publicação do app
(`.github/workflows/pages.yml`), então este comando não publica nada: ele
confere se a publicação deu certo e entrega ao humano o que a Action não faz —
republicar o Apps Script e atualizar a planilha.

Aqui não há loja, versão nem pacote assinado: o repositório não tem tags e o
`version` do `package.json` fica em `0.1.0`. A versão no ar é o commit da `main`.

## 1. Ponto de partida

```bash
git fetch origin
git status -sb
git rev-parse --short origin/main
```

- Alteração pendente ou commit que ainda não está na `origin/main`: pare e peça
  o `/fechar` antes.
- Guarde o commit da `origin/main`: é ele que tem de estar no ar.

## 2. A Action

```bash
gh run list --workflow pages.yml --branch main --limit 1 --json databaseId,status,conclusion,headSha,url
```

- `headSha` diferente do commit do passo 1: a Action daquele push ainda não
  apareceu. Espere um instante e consulte de novo uma vez; se continuar sem
  aparecer, diga isso.
- Em andamento: `gh run watch <databaseId> --exit-status`, uma única chamada
  que bloqueia até o fim. Não faça laço de `gh run list`.
- Falhou: `gh run view <databaseId> --log-failed`, diga em que passo (`npm ci`,
  `npm test`, `npm run build` ou o deploy) e por quê. Não dispare de novo às
  cegas. Se o erro for de Pages não habilitado, o passo único está em
  `README.md`, seção "Publicação". Rodar de novo com `gh workflow run pages.yml`
  só com aval do humano.

## 3. O site

O endereço está no `README.md`, seção "Publicação".

```powershell
(Invoke-WebRequest -UseBasicParsing https://arkanntus.github.io/BGM/).StatusCode
```

Esperado: `200`. O Pages pode levar um minuto para trocar o conteúdo; um `200`
logo após o deploy não prova que a versão nova já está servida — diga isso em
vez de afirmar.

## 4. O que a Action não faz

O app novo conversa com o Apps Script **que está implantado**, e ele só muda
quando o humano o republica. Veja o que mudou no back-end:

```bash
git log --oneline -10 -- apps-script/
```

1. Confira que `VERSAO` em `apps-script/Code.gs` e `VERSAO_SCRIPT` em
   `src/dados.ts` têm o mesmo número. Se diferem, é defeito: pare e relate.
2. Não existe registro de qual versão do `Code.gs` está implantada. Mostre ao
   humano os commits acima e pergunte a partir de qual o script dele está
   atrás. Se nenhum commit é posterior à última republicação, não há passo
   manual de script.
3. Se há mudança pendente no script, entregue o roteiro de `apps-script/README.md`:
   colar o `Code.gs` novo no editor e usar Implantar › Gerenciar implantações ›
   Editar › Nova versão, para manter o mesmo endereço. Se `VERSAO` subiu, avise
   que o app mostra o aviso de script desatualizado até isso ser feito.
4. A mudança alterou abas, colunas ou fórmulas da planilha (o contrato de
   `Rotação`, `Cuidados` e `Config`): a planilha modelo precisa ser atualizada
   e cada cópia já em uso também. Diga o que muda em cada uma.
5. Leia o `BACKLOG.md`: item cujo gatilho é "mexer no back-end" e que entra
   nesta mudança vai para a lista, com o "o que fazer" dele.

Você não tem acesso ao Apps Script nem à planilha: não finja ter conferido o que
está implantado. Quem executa esses passos é o humano.

## 5. Entregar

- Commit publicado, endereço da execução da Action e o resultado real dela
  (`success`, `failure`, em andamento).
- Resultado do site: status HTTP e a ressalva do cache, se for o caso.
- Passos manuais pendentes, numerados, prontos para seguir. Nenhum pendente:
  diga "nada a fazer no Apps Script nem na planilha".
- Não escreva "publicado" se a Action não terminou com sucesso.
