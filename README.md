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

## Estrutura

- `src/regras.ts`: dias sem abrir, status, vencimento, gastos por mês.
- `src/dados.ts`: leitura e gravação na planilha.
- `src/ui.tsx`: componentes da tela "Fundamentos" e roteador por hash.
- `src/telas/`: Rodízio (lista e estante, com seleção de vários jogos), Registrar, Registrar jogos marcados, Jogo, Editar jogo, Acervo, Gastos (colunas e mapa), Ajustes, Conectar.
- `apps-script/`: API da planilha e migração do Histórico para a aba Cuidados.

## Publicação

O workflow `.github/workflows/pages.yml` testa, gera e publica o app no GitHub Pages a cada envio para a `main`.
Para ativar (uma vez): no GitHub, Settings › Pages › Build and deployment › Source: **GitHub Actions**.
O endereço fica `https://arkanntus.github.io/BGM/`. Repositório privado exige plano pago para usar o Pages.
