# Pixel Pot

O Pixel Pot é um app de mesa de apostas virtual, em pixel art, para jogos de cartas presenciais.

Os amigos jogam com um baralho de verdade, e o celular de cada um controla o dinheiro virtual: saldos, apostas, pote, vencedor e eliminações. O app não conhece o jogo de cartas e serve para qualquer jogo.

Com o dinheiro virtual, cada jogador também pode comprar aprimoramentos, efeitos que ajudam quem compra ou atrapalham os outros.

Cada jogador entra pelo link da sala, só com um apelido, sem login e sem instalar nada, pelo celular, pelo tablet ou pelo notebook. O dinheiro é sempre virtual: não há compra de fichas nem prêmio real.

O app já dá para jogar em <https://pixel-pot.enzomurayama.workers.dev> e continua em desenvolvimento. O [roteiro](docs/roteiro-mvp.md) lista as etapas até o MVP.

## Como funciona uma rodada

1. **Ante.** Todos pagam o valor mínimo para o pote, e o grupo distribui as cartas.
2. **Compras.** Cada jogador escolhe em segredo, ao mesmo tempo que os outros, se compra um aprimoramento.
3. **Apostas.** Na sua vez, cada jogador passa, cobre, aumenta, aposta o máximo ou sai da rodada.
4. **Revelação.** O app mostra a todos as compras da rodada. Se alguma pede algo com as cartas, como descartar uma, o grupo faz isso agora.
5. **Rodada real.** O líder a inicia, e o grupo joga com o baralho, fora do app.
6. **Liquidação.** O líder, que é um dos jogadores, declara o vencedor. O app divide o pote, aplica os efeitos e elimina quem ficou com saldo abaixo do valor mínimo.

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

4. Rode o app na sua máquina. O comando roda o React e o servidor (um Worker, com um Durable Object para cada sala) no runtime da Cloudflare:

   ```bash
   pnpm dev
   ```

   Abra <http://localhost:5173>. Para testar com mais de um jogador na mesma máquina, abra o link da sala em outro navegador ou numa janela anônima, um para cada jogador: as abas do mesmo navegador dividem o mesmo assento.

5. Antes do primeiro `pnpm check`, instale os navegadores dos testes de ponta a ponta. O comando pede a senha do computador, para instalar as dependências deles:

   ```bash
   pnpm --filter @pixel-pot/e2e exec playwright install --with-deps chromium webkit
   ```

6. Antes de abrir uma PR, rode a mesma verificação do CI. Ela roda o lint, a conferência da documentação, a checagem de tipos, os testes, o build e os testes de ponta a ponta, que precisam das portas 4173 e 4174 livres:

   ```bash
   pnpm check
   ```

## Onde está cada coisa

| Pasta | O que tem |
|---|---|
| `packages/engine/` | As regras do jogo, em funções puras, e as mensagens entre o cliente e o servidor |
| `apps/pixel-pot/src/client/` | As telas, em React |
| `apps/pixel-pot/src/worker/` | O servidor: um Durable Object por sala, isto é, uma instância de servidor da Cloudflare com o próprio armazenamento |
| `e2e/` | Os testes de ponta a ponta, com vários jogadores |
| `docs/` | A documentação |

| Para saber | Leia |
|---|---|
| Uma regra do jogo, a arquitetura, a stack ou o motivo de uma decisão | [Especificação do projeto](docs/especificacao-projeto.md). Quando outro documento discordar dela, vale a especificação |
| Como fazer e entregar uma mudança, como testar, o deploy, o que cada etapa fez e o que falta conferir | [Roteiro do MVP](docs/roteiro-mvp.md) |
| O que significa um termo do jogo, usado no código e na interface | [Glossário](GLOSSARY.md) |
| As cores, a fonte, o layout e o estilo das telas | [Guia visual](docs/guia-visual.md) |
| Como desenhar e incluir um sprite | [Arte do jogo](apps/pixel-pot/src/client/arte/LEIA-ME.md) |
| Por que a arte é feita em PNG | [ADR-0001](docs/adr/0001-sprites-em-png-com-cores-chave.md) |

## Licença

O projeto usa a [licença MIT](LICENSE).
