# Pixel Pot

O Pixel Pot é um app de mesa de apostas virtual, em pixel art, para jogos de cartas presenciais.

Os amigos jogam com um baralho de verdade, e o celular de cada um controla o dinheiro virtual: saldos, apostas, pote, vencedor e eliminações. O app não conhece o jogo de cartas e serve para qualquer jogo.

Com o dinheiro virtual, cada jogador também pode comprar aprimoramentos, efeitos que ajudam quem compra ou atrapalham os outros.

Cada jogador entra pelo link da sala, só com um apelido, sem login e sem instalar nada, pelo celular, pelo tablet ou pelo notebook. Quem quiser pode adicionar o app à tela inicial do celular, porque ele é uma PWA. O dinheiro é sempre virtual. Não há compra de fichas nem prêmio real.

O app está em desenvolvimento. O [roteiro](docs/roteiro-mvp.md) lista as etapas até o MVP. Quando estiver no ar, o endereço será <https://pixel-pot.enzomurayama.workers.dev>.

## Como funciona uma rodada

1. **Ante.** Todos pagam o valor mínimo para o pote.
2. **Compras.** Cada jogador escolhe em segredo, ao mesmo tempo que os outros, se compra um aprimoramento.
3. **Apostas.** Na sua vez, cada jogador passa, cobre, aumenta, aposta o máximo ou sai da rodada.
4. **Revelação.** O app mostra a todos as compras da rodada.
5. **Rodada real.** O grupo joga a rodada com o baralho, fora do app.
6. **Liquidação.** O líder declara o vencedor. O app divide o pote, aplica os efeitos e elimina quem ficou com saldo abaixo do valor mínimo.

## Setup local

### Pré-requisitos

- Node 26. Instale pelo [nvm](https://github.com/nvm-sh/nvm):

  ```bash
  nvm install 26
  nvm alias default 26
  ```

- pnpm. Instale com o Node 26 já ativo, porque o Node 25 em diante não traz o Corepack:

  ```bash
  npm install -g pnpm
  ```

- Git. Para abrir PRs pelo terminal, instale também o [GitHub CLI](https://cli.github.com/) e rode `gh auth login`.

### Passo a passo

1. Clone o repositório:

   ```bash
   git clone https://github.com/enzomurayama/pixel-pot.git
   cd pixel-pot
   ```

2. Ative a versão do Node do projeto. O `nvm use` lê a versão do arquivo `.nvmrc`:

   ```bash
   nvm use
   ```

3. Instale as dependências:

   ```bash
   pnpm install
   ```

4. Rode o app na sua máquina. O comando roda o React, o Worker e o Durable Object no runtime da Cloudflare:

   ```bash
   pnpm dev
   ```

5. Antes de abrir uma PR, rode a mesma verificação do CI. Ela roda o lint, a checagem de tipos, os testes e o build:

   ```bash
   pnpm check
   ```

## Documentação

- A [especificação do projeto](docs/especificacao-projeto.md) tem as regras do jogo, a arquitetura e as decisões. Quando outro documento discordar dela, vale a especificação.
- O [roteiro de implementação do MVP](docs/roteiro-mvp.md) lista as etapas, em ordem, até o MVP no ar.
- O [glossário](GLOSSARY.md) define o vocabulário do jogo, usado no código e na interface.
- O [guia visual](docs/guia-visual.md) tem a paleta, a fonte, o layout da mesa e as regras de estilo da arte e das telas.

## Licença

O projeto usa a [licença MIT](LICENSE).
