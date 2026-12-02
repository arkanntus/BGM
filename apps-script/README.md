# Apps Script do BGM

O `Code.gs` transforma a planilha "Rotação de jogos" na API do app. Não há servidor próprio.

Comece pela [planilha modelo](../README.md#planilha-modelo-comece-por-aqui): faça uma cópia dela antes de instalar.

A planilha já vem preparada: a aba `Cuidados` guarda uma linha por sessão de cuidado, a aba `Config`
guarda o intervalo, e as colunas Abertura, Troca sílica, Limpeza e Histórico da aba `Rotação`
são fórmulas sobre `Cuidados`. A aba `Rotação (antes da migração)` é a cópia de antes da mudança.

## Instalação (uma vez)

1. Na planilha: Extensões › Apps Script. Apague o conteúdo do `Código.gs` e cole o `Code.gs`.
2. Configurações do projeto (ícone de engrenagem):
   - Fuso horário: `(GMT-03:00) Horário de Brasília`.
   - Propriedades do script › Adicionar: `CHAVE` com uma senha longa e aleatória (30+ caracteres).
3. Implantar › Nova implantação › tipo App da Web:
   - Executar como: **eu**
   - Quem pode acessar: **qualquer pessoa** (a `CHAVE` protege leitura e gravação)
   - Autorize o acesso quando o Google pedir.
4. Copie o endereço que termina em `/exec`. No app, abra Acervo › Conectar a planilha
   e cole o endereço e a chave. Repita em cada aparelho.

Ao alterar o `Code.gs`, use Implantar › Gerenciar implantações › Editar › Nova versão,
para manter o mesmo endereço.
