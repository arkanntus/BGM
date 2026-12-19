# BGM
BGM - Board Game Manager: controle do rodízio de abertura dos jogos de tabuleiro, com compras e vendas.

- Front: Vite + React + TypeScript, uma página responsiva por tela (celular primeiro).
- Dados: Google Planilhas via Apps Script (`apps-script/`). Sem planilha conectada, o app usa dados de exemplo.

```
npm install
npm run dev     # abre em http://localhost:5173 (e na rede local, para testar no celular)
npm test        # regras do rodízio e dos gastos
npm run build   # gera dist/, pronto para GitHub Pages
```

## Planilha modelo (comece por aqui)

Não tem planilha ainda? Use a modelo, já com as abas, as fórmulas e três jogos de exemplo:

**[Abrir a planilha modelo e fazer uma cópia](https://docs.google.com/spreadsheets/d/1c1eIzGttRZvYxv-l4B2SAIzwdH1Qy8Vjw5Rx8FwCmd8/copy)**

O Google pergunta se você quer "Fazer uma cópia": confirme (é preciso estar logado numa conta Google). A cópia vai para o seu Drive e é só sua.
A aba "Como usar" da própria planilha explica o dia a dia. Resumo:

1. Na aba `Rotação`, uma linha por jogo (colunas A a G). As colunas H a N são fórmulas: não digite nelas.
2. Na aba `Cuidados`, uma linha a cada abertura, troca de sílica ou limpeza. O nome do jogo precisa ser igual ao da `Rotação`.
3. Na aba `Config`, B1 é o intervalo entre aberturas, em dias.
4. Apague os 3 jogos e as linhas de exemplo e cadastre os seus.

Só a planilha já resolve o controle. Para usar o app no celular, siga a instalação em [apps-script/README.md](apps-script/README.md) com a sua cópia.

> Não renomeie as abas `Rotação`, `Cuidados` e `Config` nem mude a ordem das colunas: o app e o `Code.gs` dependem disso.

## Estrutura

- `src/regras.ts`: dias sem abrir, status, vencimento, gastos por mês.
- `src/dados.ts`: leitura e gravação na planilha.
- `src/ui.tsx`: componentes da tela "Fundamentos" e roteador por hash.
- `src/telas/`: Rodízio (lista e estante, com seleção de vários jogos), Registrar, Registrar jogos marcados, Jogo, Editar jogo, Acervo, Gastos (um cartão por ano, que abre nos meses e nos jogos comprados e vendidos), Ajustes, Conectar.
- `apps-script/`: API da planilha e migração do Histórico para a aba Cuidados.

## Publicação

O workflow `.github/workflows/pages.yml` testa, gera e publica o app no GitHub Pages a cada envio para a `main`.
Para ativar (uma vez): no GitHub, Settings › Pages › Build and deployment › Source: **GitHub Actions**.
O endereço fica `https://arkanntus.github.io/BGM/`. Repositório privado exige plano pago para usar o Pages.
