# Apps Script do BGM

O `Code.gs` transforma a planilha na API do app. Não há servidor próprio.

## Instalação (uma vez)

1. **Faça uma cópia da planilha** (Arquivo › Fazer uma cópia) e trabalhe nela até conferir o resultado.
2. Confira se a aba dos jogos se chama `Jogos` e se as colunas estão na ordem
   `Jogo | Acompanha | Compra | Valor | Tenho | Venda | Valor | Abertura | Troca sílica | Limpeza | Histórico`.
   Se a aba tiver outro nome, ajuste `ABA_JOGOS` no topo do `Code.gs`.
3. Na planilha: Extensões › Apps Script. Apague o conteúdo e cole o `Code.gs`.
4. Configurações do projeto › Propriedades do script: crie `CHAVE` com uma senha longa qualquer.
5. Rode a função `migrar` uma vez (selecione-a e clique em Executar; autorize o acesso).
   Ela guarda uma cópia da aba `Jogos`, cria as abas `Cuidados` e `Config` e troca
   Abertura, Troca sílica, Limpeza e Histórico por fórmulas. Veja o registro de execução:
   linhas do Histórico sem data são listadas lá.
6. Implantar › Nova implantação › App da Web:
   - Executar como: **eu**
   - Quem pode acessar: **qualquer pessoa** (a `CHAVE` protege leitura e gravação)
7. Copie o endereço que termina em `/exec`. No app, abra Acervo › Conectar a planilha
   e cole o endereço e a chave.

Ao alterar o `Code.gs`, use Implantar › Gerenciar implantações › Editar › Nova versão,
para manter o mesmo endereço.
