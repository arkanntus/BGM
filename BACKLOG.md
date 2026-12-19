# Backlog

## Renomear "Limpeza" para "Tratamento" também na planilha e no script

No app (front) o rótulo já é **Tratamento**: o que se faz na caixa é sanol, tratamento de manual e manutenção, não só limpeza.
Por baixo, porém, o nome antigo continua:

- a coluna **Limpeza** da planilha (abas `Cuidados` e `Rotação`), lida e gravada pelo `apps-script/Code.gs`;
- o campo `limpeza` no código (`Acao` em `src/regras.ts`, `Cuidado`, testes e `src/dados.ts`);
- o texto da documentação (`README.md` e `apps-script/README.md`).

**Quando fazer:** junto da próxima mudança que mexer no back-end (planilha, Apps Script ou formato dos dados), para não gerar um trabalho de migração só para isso.

**O que fazer nessa hora:**

1. Renomear a coluna na planilha modelo e nas planilhas já em uso (cada pessoa precisa atualizar a sua cópia, ou o script precisa aceitar os dois nomes por um tempo).
2. Ajustar o `Code.gs` e republicar o Apps Script.
3. Trocar `limpeza` por `tratamento` no código, nos testes e nos dados de exemplo.
4. Atualizar os dois README.
5. Avaliar trocar o ícone da ação (hoje um brilho) por algo que combine mais com tratamento.
