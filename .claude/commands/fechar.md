---
description: Fecha o trabalho no BGM — portões de qualidade, commit e push na main (que publica no Pages)
---

# Fechar

Última fase do ciclo. O código está escrito; agora ele passa pelos portões e
entra na `main`.

**Neste repo o push na `main` é a publicação.** A Action
`.github/workflows/pages.yml` roda `npm ci`, `npm test` e `npm run build` e, se
passar, publica no GitHub Pages. Ela não é um aviso depois do fato: os portões
abaixo são a última barreira antes de o app mudar no ar.

## 1. Ver o que mudou

```bash
git status --short
git diff HEAD
```

Diff vazio: diga isso e pare.

## 2. Portões de revisão

Rode os que couberem ao que mudou — **em paralelo**, numa única mensagem, via
ferramenta `Agent`. Não invoque agente cujo território o diff nem tocou.

| `subagent_type` | Rode quando |
|---|---|
| `react-reviewer` | mudou qualquer `.ts` ou `.tsx` em `src/` |
| `sheet-guardian` | mexeu em `apps-script/`, em `src/dados.ts` ou nos tipos de `src/regras.ts` que viram coluna ou campo da planilha |
| `vitest-writer` | a mudança tem regra nova ou alterada em `src/regras.ts` que a suíte atual não cobre |
| `docs-writer` | mudou comando, estrutura de arquivos, tela ou fluxo descrito no `README.md`, no `apps-script/README.md` ou no `BACKLOG.md` |

Considere também `/code-review` — ele é mais afiado em bug genérico do que o
`react-reviewer`, que por sua vez conhece as regras daqui. Os dois se somam.

## 3. Portão de comando

```powershell
npm test
npm run build
```

O `build` roda `tsc --noEmit` antes do `vite build`, então ele é o typecheck — e
`tsconfig.json` inclui `src/`, ou seja, erro de tipo em teste também o quebra.

- Mexeu em dependência: confira que o `package-lock.json` foi atualizado junto.
  A Action usa `npm ci`, que falha se os dois divergirem.
- Mexeu em `.github/workflows/`: nenhum comando local valida o workflow. Diga ao
  humano que ele só é conferido depois do push.
- Mexeu só no `apps-script/Code.gs`: não há teste nem build para ele. Revise à
  mão e deixe claro que o script no ar só muda quando o humano o republicar
  (isso é do `/publicar`).

## 4. Tratar o retorno

Corrija o que for real. Diga ao humano o que você **descartou e por quê** —
achado ignorado em silêncio é pior que achado nenhum. Correção grande pede o
portão de novo.

## 5. Commit

Peça o aval do humano antes de commitar.

- Assunto curto, uma única mudança lógica, em português, com o verbo no
  presente como no histórico (`Corrige …`, `Renomeia …`, `Documenta …`). Mudança
  de uma tela leva o nome dela na frente (`Rodízio: …`, `Gastos: …`).
- Só os arquivos que você alterou, por nome. **Nunca `git add .`** — pode
  arrastar arquivo solto ou trabalho de uma sessão paralela.
- Duas mudanças lógicas na árvore pedem dois commits.

## 6. Integrar

Este repositório vai direto para a `main`, com push direto, sem Pull Request.
Se estiver em worktree ou branch de trabalho:

```bash
git fetch origin && git rebase origin/main
```

Rode os testes de novo depois do rebase, e então `git push origin HEAD:main`
(do worktree, `HEAD:main`; na própria `main`, `git push origin main`).

Se estava num worktree, sincronize a `main` local do checkout principal
(`D:\Anderson\BGM`), que o worktree não atualiza sozinho. Antes, confira com
`git status --short` que não há alteração pendente nele; se houver, avise o
humano em vez de mexer.

```bash
git -C D:/Anderson/BGM fetch origin
git -C D:/Anderson/BGM merge --ff-only origin/main
```

Só abra PR se o humano pedir explicitamente. Nesse caso: título curto, corpo em
português, `gh pr create`, e acompanhe pelas ferramentas `ccd_pr` em vez de
chamar `gh` em laço. Sem auto-merge.

## 7. Relatar

Lista curta: o que foi commitado, o resultado **real** de `npm test` (número de
testes) e de `npm run build`, e o que ficou de fora. Portão que não pôde rodar se
relata como não rodado — nunca como aprovado.

Feito o push, diga que a Action já foi disparada e que `/publicar` confere se o
app subiu e lista o que precisa de passo manual (Apps Script, planilha modelo).
Não espere a Action terminar aqui.
