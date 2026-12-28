# Rastreador de tickets: Markdown local

Os tickets e as especificações deste repositório ficam em arquivos Markdown, em `.scratch/`. A pasta é versionada e só existe quando há um assunto aberto: depois de resolvido, o que foi decidido vai para `docs/`, e a pasta do assunto sai. Os 13 tickets que planejaram o MVP estão no git, na tag `docs-antes-da-revisao`, em `.scratch/roteiro-mvp/`.

Os bugs e os ajustes que saem das partidas de teste não viram issues do GitHub nem tickets em `.scratch/`: viram etapas novas do [roteiro](../roteiro-mvp.md), com o próximo ID livre (seção 2.1 do roteiro).

## Convenções

- Um assunto por pasta: `.scratch/<assunto>/`.
- A especificação do assunto fica em `.scratch/<assunto>/spec.md`.
- Cada ticket é um arquivo em `.scratch/<assunto>/issues/<NN>-<slug>.md`, numerado a partir de `01`, nunca um arquivo único com todos.
- O estado do ticket fica numa linha `Status:` perto do topo do arquivo.
- Comentários e histórico da conversa vão no fim do arquivo, sob o título `## Comments`.

## Quando uma skill pede para "publicar no rastreador"

Crie um arquivo novo em `.scratch/<assunto>/`, criando a pasta se for preciso.

## Quando uma skill pede para "buscar o ticket"

Leia o arquivo no caminho indicado. Normalmente o dono passa o caminho ou o número do ticket.

## Wayfinding operations

Usadas pela `/wayfinder`. O **mapa** é um arquivo com um arquivo **filho** por ticket.

- **Mapa**: `.scratch/<esforço>/map.md` (o corpo com Notes, Decisions so far e Not yet specified).
- **Ticket filho**: `.scratch/<esforço>/issues/NN-<slug>.md`, numerado a partir de `01`, com a pergunta no corpo. A linha `Type:` registra o tipo (`research`, `prototype`, `grilling` ou `task`); a linha `Status:` registra `claimed` ou `resolved`.
- **Bloqueio**: uma linha `Blocked by: NN, NN` perto do topo. Um ticket fica desbloqueado quando todos os arquivos listados estão `resolved`.
- **Fronteira**: procure em `.scratch/<esforço>/issues/` os tickets abertos, desbloqueados e não reivindicados; o de menor número vem primeiro.
- **Reivindicar**: mude para `Status: claimed` e salve antes de qualquer trabalho.
- **Resolver**: acrescente a resposta sob o título `## Answer`, mude para `Status: resolved` e acrescente um ponteiro (resumo e link) sob o título `## Decisions so far` do `map.md`.
