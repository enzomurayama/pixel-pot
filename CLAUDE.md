# Pixel Pot

O Pixel Pot é uma mesa de apostas virtual, em pixel art, para jogos de cartas presenciais: o baralho é real, e o celular de cada um controla o dinheiro virtual. É um web app com React e um Durable Object da Cloudflare por sala, num monorepo pnpm.

- [Especificação](docs/especificacao-projeto.md): as regras do jogo, a arquitetura e as decisões.
- [Roteiro do MVP](docs/roteiro-mvp.md): as etapas `E-xx`, em ordem, até o MVP no ar.
- [Glossário](GLOSSARY.md): o vocabulário do domínio.
- [Guia visual](docs/guia-visual.md): a paleta, a fonte, o layout e as regras de estilo, com as decisões do protótipo visual.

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
- `pnpm check`: lint, tipos, testes e build, como no CI. Rode antes de entregar.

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
