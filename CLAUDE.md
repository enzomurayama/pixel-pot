# Pixel Pot

O Pixel Pot é uma mesa de apostas virtual, em pixel art, para jogos de cartas presenciais: o baralho é real, e o celular de cada um controla o dinheiro virtual. É um web app com React e um Durable Object da Cloudflare por sala, num monorepo pnpm.

## Onde procurar

Não é preciso ler tudo: vá ao documento do assunto.

- **Regra do jogo, limite ou valor padrão:** [especificação](docs/especificacao-projeto.md), seção 6. Cada regra tem um ID (`APO-07`): procure por ele com `grep`, também no código e nos testes.
- **Fases e comandos:** especificação, seção 5.
- **Arquitetura, stack e custos:** especificação, seções 9 e 10.
- **Motivo de uma decisão e alternativas recusadas:** especificação, seções 13 a 15 (`D-x`, `P-xx`, `T-xx`, `G-xx`).
- **Processo, testes, deploy e o que cada etapa `E-xx` fez:** [roteiro do MVP](docs/roteiro-mvp.md).
- **Tela, cor, fonte, medida ou texto da interface:** [guia visual](docs/guia-visual.md).
- **Desenhar ou incluir um sprite:** [LEIA-ME da arte](apps/pixel-pot/src/client/arte/LEIA-ME.md); o motivo está no [ADR-0001](docs/adr/0001-sprites-em-png-com-cores-chave.md).
- **Vocabulário:** [glossário](GLOSSARY.md).

## Precedência

1. As regras da seção 6 da especificação.
2. O resto da especificação.
3. O roteiro.
4. O código.

Código que contraria uma regra é bug. Mudar uma regra [Decidido] exige o aval do dono. O que os documentos não cobrem vira pergunta ao dono, não decisão do agente.

## Comandos

- Node 26, pelo `.nvmrc` (`nvm use`).
- `pnpm install`: instala as dependências.
- `pnpm dev`: roda o app, com o Worker no runtime da Cloudflare.
- `pnpm check`: lint, documentação, tipos, testes, build e ponta a ponta, como no CI. Rode antes de entregar. Os navegadores do Playwright se instalam uma vez ([README](README.md#passo-a-passo)), e as portas 4173 e 4174 precisam estar livres: com elas ocupadas, o teste usa o app de quem as ocupa.

## Documentação

- Cada informação mora num documento só, e os outros apontam para ele.
- Os IDs e os números de seção não mudam nem são reaproveitados: o código os cita. Uma seção que sai deixa o número, o título e uma linha que diz para onde foi.
- Ao citar uma seção de outro documento, diga de qual é ("seção 8 do guia visual"). O `pnpm check` confere os links, os IDs e as seções.

## Idiomas

- Documentos e nomes de teste em português do Brasil.
- No código, os termos do [glossário](GLOSSARY.md).
- Branches, commits, títulos e corpos de PR em inglês.

## Agent skills

### Issue tracker

Os tickets ficam em Markdown local, em `.scratch/`; os bugs das partidas de teste viram etapas do roteiro. Ver `docs/agents/issue-tracker.md`.

### Domain docs

Um só contexto: o `GLOSSARY.md` na raiz e os ADRs em `docs/adr/`. Ver `docs/agents/domain.md`.

### Etapas do roteiro

Como começar, implementar e entregar uma etapa do roteiro. Ver `docs/agents/etapas.md`.
