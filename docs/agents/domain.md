# Documentos do domínio

Como as skills de engenharia devem usar a documentação do domínio deste repositório ao explorar o código.

## Antes de explorar, leia

- **`GLOSSARY.md`**, na raiz do repositório. Este repositório tem um só contexto.
- **`docs/adr/`**: os ADRs que tocam a área em que você vai trabalhar.

Se algum desses arquivos não existir, **siga em silêncio**. Não aponte a ausência nem sugira criá-los de antemão: a skill `domain-modeling` os cria quando um termo ou uma decisão é de fato resolvido. Hoje ainda não há `docs/adr/`; ele nasce com o primeiro ADR.

As regras do jogo ficam na [especificação](../especificacao-projeto.md), que prevalece sobre o glossário e os ADRs (ver a precedência no [`CLAUDE.md`](../../CLAUDE.md)).

## Estrutura dos arquivos

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-<decisao>.md
│   └── 0002-<decisao>.md
├── packages/engine/
└── apps/pixel-pot/
```

## Use o vocabulário do glossário

Quando o que você escreve nomeia um conceito do domínio (título de ticket, proposta de refatoração, hipótese, nome de teste), use o termo como está definido no `GLOSSARY.md`. Não troque por sinônimos que o glossário manda evitar.

Se o conceito de que você precisa não está no glossário, isso é um sinal: ou você está inventando uma linguagem que o projeto não usa (reconsidere), ou há uma lacuna real (anote para a `domain-modeling`).

## Aponte conflitos com ADRs

Se o que você escreve contradiz um ADR existente, diga isso explicitamente em vez de passar por cima dele:

> _Contradiz o ADR-0007 (pedidos com event sourcing), mas vale reabrir porque…_
