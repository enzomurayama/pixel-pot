# Pixel Pot: roteiro de implementação do MVP

| Campo | Valor |
|---|---|
| Projeto | Pixel Pot (`pixel-pot`) |
| Endereço | <https://pixel-pot.enzomurayama.workers.dev> |
| Regras | [Especificação do projeto](especificacao-projeto.md) |
| Situação | As 53 etapas estão concluídas; há conferências do dono pendentes ([seção 4](#4-visão-geral)) |
| Última revisão | 28/12/2026 |

Este roteiro é a lista ordenada de etapas até o MVP do Pixel Pot no ar. Ele diz também como uma etapa nova é feita e entregue (seção 2), como o projeto é testado (seção 3) e o que cada etapa concluída decidiu (a partir do Marco 1).

O MVP é a especificação inteira: todas as regras da seção 6 da especificação, a arquitetura da seção 9 da especificação, o visual final da seção 11 da especificação e o Wake Lock. Ficam de fora só o que ela deixa para depois: potes paralelos (APO-07), limite de criação de salas por IP (seção 10.1 da especificação), domínio próprio (D-8) e vibração em "sua vez" (VIS-02).

A especificação é a fonte da verdade: se uma etapa contrariar uma regra, vale a regra.

---

## 1. Termos

Estes termos são do processo, não do jogo, e por isso não vão para o glossário.

- **Roteiro:** este arquivo.
- **Etapa:** uma unidade do roteiro, com um ID `E-xx`. Cite sempre o ID (`E-14`), para não confundir com as fases da rodada (glossário), que a especificação às vezes também chama de "etapa".
- **Marco:** um grupo de etapas que termina com algo jogável ou visível no deploy. São seis, na seção 4.
- **Partida de teste:** etapa Sem PR do dono no fim de um marco jogável: jogar uma partida real com os amigos no deploy e registrar o que muda.

## 2. Como funcionam as etapas

### 2.1 IDs e ordem

- Cada etapa tem um ID estável, que nunca é renumerado, como as regras da especificação. Uma etapa removida continua no arquivo, marcada como removida; uma etapa nova ganha o próximo número livre e entra na posição em que deve ser feita. Por isso os números não seguem a ordem do arquivo.
- A ordem do arquivo é a ordem sugerida. Quem manda é o campo **Depende de**: uma etapa pode começar quando todas as etapas de que depende estiverem concluídas, e várias podem correr em paralelo.
- As etapas do `engine` são a exceção: formam uma fila, cada uma depois da anterior, porque todas mexem no `Estado`, no esquema Zod e no gerador do fast-check.
- Os marcos não são barreiras: uma etapa de um marco pode começar antes de o anterior terminar. As partidas de teste são: cada uma bloqueia o marco seguinte.
- O ID aparece no título da PR e no commit (`feat(engine): bets and round cap (E-14)`).

### 2.2 Tipos

| Tipo | O que é | Branch | Como termina |
|---|---|---|---|
| **PR** | Código ou documentação versionada | `<tipo>/<descricao-curta>`, em inglês | Mesclada na `main` (squash, merge commit ou rebase) |
| **Protótipo** | Código descartável para tomar uma decisão | `prototype/<descricao>` | Nunca mesclada; a decisão é registrada na especificação num commit de documentação na `main` |
| **Sem PR** | Trabalho manual (contas, configurações, partidas de teste, revisões) | — | Quem fez registra o resultado num commit de documentação na `main` |

### 2.3 Modelo de etapa

```markdown
### E-07 · <título>

- **Tipo:** PR | Protótipo | Sem PR
- **Branch:** `feat/engine-betting`   (só PR e Protótipo)
- **Responsável:** agente | dono   (só Sem PR)
- **Depende de:** E-03, E-05   (ou "—")
- **Regras:** APO-01 a APO-07, CONF-02   (ou "—")
- **Escopo:** o que entra
- **Fora:** o que fica para outra etapa, com o ID dela
- **Pronto quando:** lista verificável
- **Status:** pendente | em andamento | concluída (link da PR)
```

Uma etapa tem de caber numa sessão de agente; se não cabe, vira duas.

As etapas concluídas estão resumidas: ficaram o Status, as Regras e as decisões que ajudam a entender ou a mudar o que foi feito. O texto completo delas está no git (tag `docs-antes-da-revisao`). Uma etapa descreve o que valia quando foi concluída: onde a especificação ou o guia visual disserem outra coisa, valem eles.

### 2.4 Status

- **pendente:** ninguém começou.
- **em andamento:** ao começar, o agente faz na `main` o commit `docs(roteiro): start E-xx`, que muda o Status, e faz o push dele. Esse commit reserva a etapa, para outra sessão não pegar a mesma.
- **concluída:** numa etapa PR, a própria PR muda o Status e põe o link dela. Num Protótipo ou numa etapa Sem PR, quem fez o trabalho muda o Status no commit de documentação que registra o resultado. O Status pode trazer "conferência do dono pendente" (seção 2.7), e a etapa conta como concluída para quem depende dela.

### 2.5 Fluxo de uma etapa PR

O passo a passo para os agentes está em [`docs/agents/etapas.md`](agents/etapas.md). Em resumo:

1. O agente faz o commit `docs(roteiro): start E-xx` na `main`, faz o push dele (o único push do agente) e cria a branch a partir de `origin/main` atualizada.
2. O agente implementa e faz os commits (conventional commits, em inglês), roda `pnpm check` e o `/code-review` e entrega: o nome da branch, o resultado dos dois e o título e o corpo da PR prontos para copiar.
3. O dono faz o push, abre a PR (`gh pr create`, com o modelo `.github/pull_request_template.md`) e a mescla na `main`. O modo de merge é livre: squash, merge commit ou rebase. As branches nunca são apagadas. Exceção: quando o dono decide pela execução autônoma, o agente faz este passo (seção 2.7).
4. O job `check` roda só na PR, e o merge exige que ele passe. O push na `main` não repete os testes: roda só o job `deploy`, quando a variável `DEPLOY_ENABLED` do repositório é `true`. O dono pausou o deploy em 28/12/2026.

Não há deploy nem pré-visualização nas PRs: a Cloudflare não gera URL de pré-visualização para Workers com Durable Object.

### 2.6 Itens comuns do "Pronto quando"

Cada etapa lista só o que é dela. Além disso, valem sempre:

- **Toda etapa PR:** `pnpm check` passa localmente e no CI, e o Status da etapa está "concluída" neste arquivo.
- **Toda PR do `engine`:**
  - a cobertura do `engine` é de pelo menos 90% de linhas e de ramos;
  - toda regra do campo Regras e toda linha da seção 7 da especificação que a etapa cobre tem teste, com o ID no nome (conferido com `grep` na revisão);
  - se o formato do `Estado` mudou, o `VERSAO_ESQUEMA` subiu;
  - se as mensagens mudaram de um jeito que o cliente anterior não entende (uma fase nova, por exemplo), a `VERSAO_PROTOCOLO` subiu;
  - cada comando novo dos jogadores está no `esquemaComandoCliente`, e os campos e as pré-visualizações que o Escopo promete às telas estão na `visaoDoJogador`, no `esquemaVisao` e nas exportações do `engine`. O cliente só tem a visão, então uma pré-visualização é uma função pura sobre a visão, não sobre o `Estado`;
  - cada código de erro novo tem mensagem em português no `Record<CodigoErro, string>` do cliente;
  - o gerador do fast-check cobre os comandos e os tipos de efeito novos, e as propriedades passam;
  - nenhum `Math.random()`, `Date.now()` ou texto em português dentro do `engine`, a não ser o nome e a descrição dos aprimoramentos, que são dados (ARQ-05).
- **Toda PR que mexe no servidor:** testes com o `@cloudflare/vitest-plugin` do que ela toca.
- **Toda PR com tela:**
  - nenhuma cor literal nos componentes (`grep`);
  - a arte só entra pelo gerador e pelo `<Sprite>` da E-47, sem sprite em SVG ou em CSS solto;
  - o visual segue o [guia visual](guia-visual.md), conferido pelo dono no celular;
  - a tela funciona no celular, no tablet e no notebook (VIS-02), conferida pelo dono no deploy (um tablet pode ser a emulação do navegador) e pelo teste do marco nos três viewports;
  - a seção "How to verify on the deploy" da PR diz o que olhar.
- **Toda etapa que fecha um marco:** o teste de ponta a ponta do marco (seção 3) passa no CI.

### 2.7 Execução autônoma: entrega, conferência do dono e parada

O normal é a seção 2.5: o dono faz o push, a PR e o merge. Esta seção vale só quando o dono decide que o agente entrega sozinho um conjunto de etapas, como fez nos Marcos 2 a 6. Aí ela prevalece sobre as seções 2.4 e 2.5 onde divergirem.

- **Fluxo único:** uma etapa por vez, na ordem do arquivo, sem paralelismo.
- **Entrega pelo agente:** com o `pnpm check` e o `/code-review` resolvidos, o agente faz o push da branch, abre a PR, espera o `check` do CI passar e mescla com merge commit (`gh pr merge --merge`), com o ID da etapa no título. Nunca mescla com o `check` vermelho ou pendente, nem contorna o ruleset (`--admin`). Com o deploy ligado, a etapa seguinte só começa depois que o `deploy` da `main` passar.
- **Conferência do dono:** os itens que pedem o dono, um aparelho ou o deploy não travam a etapa. Ela fica "concluída (link da PR; conferência do dono pendente: …)", com os itens que faltam, e na PR eles ficam desmarcados. O agente confere antes o que der pelo Playwright e por capturas de tela.
- **Regra de parada:** se uma etapa não passa, ou esbarra em algo que os documentos não decidem, o agente não inventa e não mescla: registra o motivo ou a pergunta no Status ("em andamento (parada: …)"), num commit de documentação na `main`, e segue para a próxima etapa que não dependa dela. Se não houver nenhuma, ou se a `main` quebrar e ele não conseguir consertar, para.
- **Visual:** a falta de um desenho pronto no guia visual não é motivo de parada. O agente compõe a tela com as peças, as cores e as regras do guia, registra a proposta nele, e o dono a confere depois (VIS-06).
- **O app no ar entre as etapas:** com o deploy ligado, cada merge vai para o ar. Uma etapa que deixa algo pela metade precisa manter o jogo funcionando até a etapa que o completa.
- **Antes de começar, o dono** instala os navegadores do Playwright, que pedem senha ([README](../README.md#passo-a-passo)).

### 2.8 Execução autônoma do Marco 3

Encerrada. O que ainda vale está na seção 2.7.

### 2.9 Execução autônoma do Marco 4

Encerrada. O que ainda vale está na seção 2.7.

### 2.10 Execução autônoma do Marco 5

Encerrada. O que ainda vale está na seção 2.7.

### 2.11 Ajustes depois do Marco 5

Encerrados (E-51, E-52 e E-53). O que ainda vale está na seção 2.7.

### 2.12 Execução autônoma do Marco 6

Encerrada. O que ainda vale está na seção 2.7, na E-39 (as skills de arte) e na E-40 (os sons).

## 3. Estratégia de testes

- **Camadas:** o `engine` tem testes de exemplo e de propriedade (Vitest e fast-check); o Durable Object é testado no runtime real (`@cloudflare/vitest-plugin`); o ponta a ponta usa o Playwright. O cliente não tem testes de componente: a lógica do store e dos seletores fica em funções testadas com Vitest puro, e as telas ficam com o Playwright.
- **Rastreabilidade:** toda PR do `engine` traz pelo menos um teste de exemplo por regra do campo Regras, com o ID no nome (`describe("APO-07 teto da menor pilha", …)`), e um teste com nome próprio para cada linha da seção 7 da especificação que a etapa cobre. Os nomes dos testes ficam em português.
- **Propriedades (fast-check):** um gerador cria sequências de comandos válidos, e cada PR que acrescenta comandos ou tipos de efeito o estende. São 100 execuções por propriedade no CI, sem rodada noturna; uma falha vira um teste de exemplo fixo, com a semente e o contraexemplo reduzido. Estão em `packages/engine/src/propriedades.test.ts`. As principais:
  - só o `BONUS_VITORIA` cria dinheiro (APR-12). A conta soma os saldos, o pote e o que saiu do jogo: compras, custo das votações, e o saldo de quem o líder eliminou ou de quem deixou a sala;
  - nenhum saldo fica negativo (APR-07);
  - a mesma semente com os mesmos comandos dá o mesmo estado (ARQ-02);
  - a `visaoDoJogador` não vaza compras alheias antes da revelação (APR-09).
- **Durable Object:** cada PR do servidor testa o que toca: `estado`, `eventos` e `sessoes` na mesma transação (ARQ-11), o estado relido do SQLite depois de recriar a instância (hibernação, T-01), os prazos com `runDurableObjectAlarm()` (ARQ-08), o handshake recusando uma versão incompatível (ARQ-10) e uma `versaoEsquema` desconhecida levando a "esta sala expirou" (ARQ-12). Prazos e tempo são testados aqui e no `engine`, não no Playwright. As exceções são o que só se vê na tela: o turno que acaba com um modal aberto, o som do fim do prazo e o intervalo da reconexão.
- **Ponta a ponta:** o Playwright roda no CI dentro do job `check`, contra o build local (o `workerd` do plugin de Vite), bloqueando o merge. Os testes de marco rodam só no Chromium, com vários contextos, nos viewports de celular, de tablet e de notebook; o teste de nitidez da arte (E-47) roda também no WebKit. Não há teste contra o deploy: as partidas de teste fazem esse papel. Há um arquivo por marco (`e2e/marco-1.spec.ts` a `e2e/marco-6.spec.ts`), que as etapas seguintes mantêm verde. Os dos Marcos 1 a 3 jogam com o catálogo desligado. O principal de cada um:

  | Marco | Teste |
  |---|---|
  | 1. Esqueleto no ar | Dois contextos: criar a sala, entrar com o apelido, ver o lobby |
  | 2. Mesa jogável | Três jogadores, partida sem aprimoramentos até o vencedor, passando pelo modal de confirmação (CONF-02) |
  | 3. Mesa robusta | Uma votação que todos votam tira o alvo da rodada (INA-02); recarregar mantém o assento (token), e a reatribuição por link de uso único funciona (SALA-09) |
  | 4. Aprimoramentos do catálogo | Rodada com compra secreta: o outro contexto só a vê na revelação (APR-09); um efeito age nas apostas e outro na liquidação; o histórico mostra a rodada |
  | 5. Personalizados | O líder cria um físico e um financeiro, edita um deles e exclui um terceiro; os dois são comprados e aparecem, com a descrição, na revelação e no histórico |
  | 6. Acabamento | As animações, os efeitos, os sons e a tela acesa, também com "menos movimento" ligado; o Wake Lock de verdade é conferido à mão num Android e num iPhone |

- **Cobertura (Istanbul):** o `engine` exige 90% de linhas e de ramos no CI; o servidor e o cliente só geram o relatório, sem mínimo.
- **Regressões:** toda correção de bug traz um teste que falhava antes dela. Os bugs de uma partida de teste viram etapas novas deste roteiro, com esse teste no "Pronto quando". Etapas Sem PR, Protótipo e de documentação não exigem testes.
- **Documentação:** o `pnpm check` confere os links, as âncoras, os IDs e as referências a seções dos documentos e dos comentários do código (`scripts/conferir-docs.mjs`).

## 4. Visão geral

| Marco | Ao fim dele | Etapas | Fecha com |
|---|---|---|---|
| 1. Esqueleto no ar | Criar a sala, entrar com o apelido e ver o lobby em tempo real, no `workers.dev` | E-01 a E-11 | E-11 |
| 2. Mesa jogável | Uma partida completa sem aprimoramentos | E-12 a E-22 e E-46 a E-50 | E-22 (partida de teste 1) |
| 3. Mesa robusta | A mesa não trava com celular bloqueado, líder sumido ou aparelho trocado | E-23 a E-27 | E-27 |
| 4. Aprimoramentos do catálogo | O twist jogável | E-28 a E-36 | E-36 (partida de teste 2) |
| 5. Personalizados | O líder cria os próprios aprimoramentos | E-37 e E-38, com os ajustes da E-51 à E-53 | E-38 |
| 6. Acabamento | O MVP no ar | E-39 a E-45 | E-45 |

**Conferências do dono pendentes:** E-38, E-41, E-42, E-43, E-44, E-45, E-51, E-52 e E-53. O que falta conferir está no Status de cada uma. Falta também o aviso "Seu assento está guardado" (seção 8 do [guia visual](guia-visual.md), "Link do assento").

**Regras sem etapa própria:** CONF-01 (não existe desfazer) e ELI-04 (sem limite de rodadas nem de tempo) são ausências, sem código a escrever. APR-03 ("quanto mais caro, maior o efeito") e o risco de design da seção 6.6 da especificação orientam os preços do catálogo, revistos na E-36. A VIS-06 (design aberto a ajustes) é uma regra de processo, sem código. A APO-08 foi removida. Toda outra regra das seções 6, 9 e 11 da especificação aparece no campo Regras de pelo menos uma etapa.

---

## Marco 1: Esqueleto no ar

Ao fim dele: criar a sala, entrar com o apelido e ver o lobby em tempo real, no `workers.dev`, passando por todas as camadas (`engine`, Durable Object, PartyServer, WebSocket e Zustand). O risco da stack está na integração, por isso ela vem antes das regras. **Concluído em 24/12/2026.**

### E-01 · Ferramentas locais

- **Status:** concluída em 23/12/2026 (Sem PR, dono).
- **Escopo:** Node 26 pelo nvm, pnpm e `gh` autenticado. Os comandos estão no [README](../README.md#setup-local). O pnpm segue sozinho o `packageManager` do repositório. O `gh` serve para abrir a PR com o título e o corpo entregues pelo agente (`gh pr create --title … --body-file …`) e para o agente ler o CI (`gh run view`).

### E-02 · Esqueleto do monorepo

- **Status:** concluída ([PR #1](https://github.com/enzomurayama/pixel-pot/pull/1)).
- **Escopo:** as escolhas de base do repositório:
  - `engineStrict: true` no `pnpm-workspace.yaml`: o `pnpm install` falha com Node abaixo do 26;
  - `biome.json` com os padrões do Biome 2, sem ajustes de estilo;
  - `tsconfig.base.json` herdado pelos pacotes, com `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `"module": "preserve"` e `"moduleResolution": "bundler"`;
  - o `engine` como código-fonte (`"exports": { ".": "./src/index.ts" }`), sem build próprio: o Vite o empacota no cliente e no Worker;
  - um só Worker serve os assets e responde `GET /api/saude` com `{ ok: true, versaoProtocolo }`, o que prova que o `engine` chega ao servidor;
  - o `.scratch/` é versionado, e não há Dependabot nem Renovate;
  - no job `deploy`, `pnpm exec cf deploy` faz o build sozinho, com `CF_SEND_TELEMETRY=false` e o `CLOUDFLARE_API_TOKEN` só no `env` desse passo. Sem `--prebuilt`, sem `--dry-run` e nunca com `--force`: um conflito com uma versão remota deve parar o deploy.

### E-03 · Cloudflare e GitHub

- **Status:** concluída em 23/12/2026 (Sem PR, dono); o primeiro deploy automático passou no [run 51486439538](https://github.com/enzomurayama/pixel-pot/actions/runs/51486439538).
- **Escopo:** a configuração de fora do repositório, para refazer ou conferir:
  - **Cloudflare:** conta pessoal no plano Free, com o subdomínio `enzomurayama.workers.dev` registrado no painel (sem ele, o deploy do CI falha).
  - **Token:** pelo modelo "Edit Cloudflare Workers", limitado à conta, sem filtro de IP e sem expiração. As permissões não foram cortadas, porque o mínimo para o `cf` não está documentado e um token granular pode não ler o subdomínio. Fica só no segredo de repositório `CLOUDFLARE_API_TOKEN`, nunca num `.env`, sem GitHub Environment. O `CLOUDFLARE_ACCOUNT_ID` não é preciso: com uma conta só, o `cf` a acha pelo token.
  - **Deploy à mão:** `cf auth login` (OAuth, sem o token) e `pnpm exec cf deploy`, em `apps/pixel-pot`. Para conferir: `https://pixel-pot.enzomurayama.workers.dev/api/saude`.
  - **Ligar o deploy do CI:** `gh variable set DEPLOY_ENABLED --body true` (hoje está `false`, seção 2.5).
  - **Merge:** auto-merge e "Automatically delete head branches" desligados, porque as branches nunca são apagadas; os três modos de merge ligados.
  - **Ruleset da `main`:** bloqueia force push, exclusão e recriação da branch, exige PR com 0 aprovações e o status `check`, sem exigir branch atualizada. O papel Repository admin tem bypass "Always", para os commits de documentação e o push do `start E-xx`. Para conferir: `gh api repos/enzomurayama/pixel-pot/rulesets`.
- **Plano B** (plugin de Vite 1.x, com `wrangler.jsonc` e `wrangler deploy`): só se o `cf deploy` falhar por defeito do CLI, e não da configuração. Conta como defeito do CLI quando o erro se repete na versão mais recente do `cf` e há uma issue aberta em `cloudflare/cf`, ou quando não há saída em uma sessão. A troca vai numa PR `fix/deploy-plugin-v1`, com o `DEPLOY_ENABLED` desligado enquanto isso, e é registrada em T-09 e na seção 10 da especificação.

### E-04 · Glossário e documentos dos agentes

- **Status:** concluída ([PR #2](https://github.com/enzomurayama/pixel-pot/pull/2)).
- **Escopo:** o `GLOSSARY.md`, no formato da skill `domain-modeling`, o `CLAUDE.md` curto, só com regras e links, e `docs/agents/`.
- **Fora, por decisão:** `AGENTS.md`; `triage-labels.md`, porque a skill `triage` não está instalada; e o formato dos commits no `CLAUDE.md`, que fica com a skill `commit` do dono.

### E-05 · Proposta de design

- **Status:** concluída em 23/12/2026 (Sem PR, agente com o aval do dono).
- **Regras:** VIS-01, VIS-02, VIS-03, VIS-04
- **Escopo:** o [guia visual](guia-visual.md), a partir de referências profissionais de pixel art, para toda a arte seguir um só padrão. Não há Figma.

### E-06 · Protótipo visual

- **Status:** concluída em 24/12/2026 (Protótipo); a branch `prototype/visual` segue no GitHub, sem PR.
- **Regras:** VIS-02, VIS-04, VIS-05
- **Escopo:** uma página com dados falsos, testada pelo dono no celular com os amigos. Dela saíram a paleta AAP-64, a fonte Jersey 10, a mesa Feltro e as cores de ficha (VIS-02, VIS-07), registradas na seção 8 do guia visual.

### E-07 · Componentes 8bitcn

- **Status:** concluída ([PR #3](https://github.com/enzomurayama/pixel-pot/pull/3)); as telas usam peças próprias, e os componentes, sem uso, saíram do repositório em 26/12/2026.
- **Regras:** VIS-04

### E-08 · Núcleo e lobby do `engine`

- **Status:** concluída ([PR #4](https://github.com/enzomurayama/pixel-pot/pull/4)).
- **Regras:** SALA-01, SALA-02, SALA-03, CONF-04 (versão), ARQ-02, ARQ-07, ARQ-12 (esquema)
- **Escopo:** a interface do núcleo, que as etapas seguintes só estendem:
  - `estadoInicial(idSala)`; `aplicar(estado, comando, contexto)`, que devolve `{ ok: true, estado }` ou `{ ok: false, erro }`; `visaoDoJogador(estado, idJogador)`; `proximoPrazo(estado)`; `esquemaEstado` (Zod) e `VERSAO_ESQUEMA`. O evento do ARQ-04 é o próprio comando aplicado: `aplicar` não devolve eventos separados.
  - O `contexto { agora, conectados, semente? }` vem do servidor em todo comando: o `engine` nunca descobre a hora, a sorte nem a presença sozinho (ARQ-02). Ele também não conhece token nem aparelho, só ids de jogador.
  - Os erros são códigos estáveis, reunidos na união `CodigoErro` (`"APELIDO_EM_USO"`, `"VERSAO_ANTIGA"`…), sem texto em português.
  - Não há comando "criar sala": o servidor chama `estadoInicial`, e o primeiro `ENTRAR` vira o líder (SALA-01), porque só o criador tem o link nesse momento.

### E-09 · Sala no servidor

- **Status:** concluída ([PR #5](https://github.com/enzomurayama/pixel-pot/pull/5)).
- **Regras:** ARQ-01, ARQ-03, ARQ-04 (log), ARQ-06, ARQ-08 (persistência), ARQ-11, ARQ-12, CONF-04 (`idComando`), SALA-12
- **Escopo:**
  - **Cano genérico:** o servidor não conhece os comandos do jogo. Ele valida a mensagem com Zod, chama `aplicar` com `agora` e uma `semente` nova a cada comando (gravada no evento), grava e manda a cada conexão a visão inteira dela, sem diffs. O erro de um comando recusado vai só para quem o enviou.
  - **Criação:** `POST /api/salas` gera o ID longo e aleatório (SALA-12) e inicializa o Durable Object com `estadoInicial`.
  - **Sala inexistente:** conectar a um Durable Object sem `estado` (nunca criado ou já limpo) é recusado com `SALA_INEXISTENTE`, para um link antigo não recriar uma sala vazia.
  - **Protocolo:** os esquemas das mensagens ficam em `packages/engine/src/protocolo/`, separados das regras. Uma mudança incompatível sobe a `VERSAO_PROTOCOLO`, não a `VERSAO_ESQUEMA`.
  - **Duplicatas:** um `idComando` repetido é procurado na tabela `eventos` (CONF-04).
  - **Hibernação no plano gratuito:** nenhuma página oficial a confirmava na pesquisa de 23/12/2026, mas nada a restringia.

### E-10 · Sessão e handshake

- **Status:** concluída ([PR #6](https://github.com/enzomurayama/pixel-pot/pull/6)).
- **Regras:** ARQ-10, SALA-08
- **Escopo:**
  - **Handshake:** a versão do protocolo vai na query do WebSocket (`?v=<versão>`). O servidor recusa no `onConnect` uma versão incompatível, com um código de fechamento próprio, e o cliente recarrega.
  - **Token:** vem na resposta do `ENTRAR` e fica em `sessoes`. Nunca vai para `eventos` nem para a URL, que pode aparecer no Workers Logs: vai na primeira mensagem, o `RECONECTAR(token)`.
  - **Visitante:** sem token, no lobby, vê a lista de apelidos e o campo para entrar; durante a partida, vê só que ela está em andamento e que o link volta a aceitar jogadores no lobby, sem a mesa.

### E-11 · Lobby no cliente

- **Status:** concluída ([PR #7](https://github.com/enzomurayama/pixel-pot/pull/7)).
- **Regras:** SALA-01, SALA-02, SALA-08, ARQ-10, ARQ-12
- **Escopo:** o store Zustand com a visão que chega do servidor, o roteador mínimo (`/` e `/s/:id`), a conexão por PartySocket com o token guardado no aparelho e as telas de sala expirada (também para `SALA_INEXISTENTE`), de versão incompatível e de partida em andamento.
  - As mensagens de erro ficam no `Record<CodigoErro, string>` do cliente: um código sem tradução quebra o `tsc`. É a única coisa do cliente que uma PR do `engine` toca. O erro aparece num toast, só para quem enviou o comando.

---

## Marco 2: Mesa jogável

Ao fim dele: uma partida completa sem aprimoramentos, o caminho da PERS-08, com eliminação e vencedor manuais e o prazo do turno. As telas usam a paleta e a fonte finais e se adaptam ao celular, ao tablet e ao notebook. As etapas seguem a ordem em que foram feitas: primeiro o `engine`, para um problema nos sprites não travar as regras.

### E-48 · Apelido de 12 caracteres e cor de ficha

- **Status:** concluída ([PR #9](https://github.com/enzomurayama/pixel-pot/pull/9)).
- **Regras:** SALA-02, VIS-04, VIS-07
- **Escopo:** o apelido de 1 a 12 caracteres (eram 16) e a cor de ficha, sorteada no `ENTRAR` pela semente do `contexto` entre as que estão livres na sala e guardada no assento. O mesmo `contexto` dá a mesma cor.

### E-46 · Telas do Marco 1 no tablet e no notebook

- **Status:** concluída ([PR #10](https://github.com/enzomurayama/pixel-pot/pull/10); conferida pelo dono em 25/12/2026).
- **Regras:** VIS-02
- **Escopo:** as telas deixam de ser uma coluna fixa de celular, e os testes de marco passam a rodar nos três viewports.

### E-12 · Começo do jogo no `engine`

- **Status:** concluída ([PR #11](https://github.com/enzomurayama/pixel-pot/pull/11)).
- **Regras:** SALA-02 (apelido travado na partida), SALA-04, SALA-05, SALA-06, SALA-07, SALA-11, SALA-15 (sem o custo da votação), ORD-01, APO-11, APR-07, PERS-08, ARQ-04 (partida no log), ARQ-07
- **Escopo:** `CONFIGURAR_SALA`, com o esquema Zod compartilhado com o formulário; `COMECAR_JOGO`; o sorteio da ordem; o ante; o fast-check.
  - O mínimo de 2 jogadores conta só quem está conectado **e** tem assento: o `conectados` do servidor inclui os visitantes.
  - O começo de uma rodada (ante, ativos, apostas zeradas) é uma função só.
  - Durante a partida, a visão de quem não tem assento não traz a mesa (SALA-07, ARQ-07).
  - O número da partida entra no `Estado`, e o servidor o grava na coluna `partida` do log.

### E-14 · Apostas no `engine`

- **Status:** concluída ([PR #12](https://github.com/enzomurayama/pixel-pot/pull/12)).
- **Regras:** APO-01, APO-02, APO-03, APO-04, APO-05, APO-06, APO-07, APO-10, APO-12, ORD-03, CONF-03 (pré-visualização), ARQ-07
- **Escopo:** `PASSAR`, `COBRIR`, `AUMENTAR(novoTotal)`, `MAXIMO` e `SAIR`, os turnos, o teto, o aumento mínimo e o fechamento da fase.
  - O `novoTotal` é quanto o jogador terá apostado na fase de apostas depois da ação, sem o ante (APO-12), nunca o acréscimo.
  - Sair da rodada é uma função só, reusada pelo tempo esgotado, pela eliminação e pela remoção.
  - A pré-visualização dá, a partir da visão, as ações permitidas, os limites do aumento, se o máximo é all-in e o valor pago e o saldo depois de cada ação.

### E-16 · Liquidação no `engine`

- **Status:** concluída ([PR #13](https://github.com/enzomurayama/pixel-pot/pull/13)).
- **Regras:** APO-09, VEN-01, VEN-02, VEN-03, VEN-04, VEN-06, VEN-07, ORD-02, ORD-04, ELI-01, ELI-02, ELI-05, ELI-08, LID-01, APR-13 (passos 2, 4 e 5), SALA-14, CONF-03 (pré-visualização), ARQ-07
- **Escopo:** a vitória automática, a rodada real, a declaração e a anulação, a liquidação sem efeitos, a eliminação por saldo, o `FIM` e a `NOVA_PARTIDA`.
  - Os comandos do líder checam a liderança, não se ele está ativo, porque o líder eliminado mantém os controles (LID-01).
  - A `LIQUIDACAO` termina no mesmo comando que a começa, e o cliente nunca a vê. Por isso, o `Estado` e a visão guardam o resultado da última rodada (vitória, empate, vitória automática ou anulação, quanto cada um recebeu e quem foi eliminado), os eliminados e os vencedores da partida.

### E-18 · Prazo do turno no `engine`

- **Status:** concluída ([PR #14](https://github.com/enzomurayama/pixel-pot/pull/14)).
- **Regras:** INA-01 (apostas), INA-03, ARQ-08 (parte do `engine`), CONF-04 (versão)
- **Escopo:** os prazos guardados no estado, `proximoPrazo` devolvendo o mais próximo e o `TEMPO_ESGOTADO` nas apostas.
  - Uma ação de aposta com `agora` igual ou maior que o prazo é recusada, mesmo que o alarme ainda não tenha disparado (INA-01), e o `TEMPO_ESGOTADO` só vale a partir do prazo.
  - Um comando feito sobre o estado anterior ao prazo é recusado pela `versao` (INA-03, CONF-04).
  - O `TEMPO_ESGOTADO` não tem jogador: nem todo comando tem um `idJogador`.

### E-20 · Controles do líder no `engine`

- **Status:** concluída ([PR #15](https://github.com/enzomurayama/pixel-pot/pull/15)).
- **Regras:** APO-09, ELI-01, ELI-03, ELI-05, ELI-06, ELI-07, INA-04, LID-01, LID-03, CONF-03 (pré-visualização), ARQ-07
- **Escopo:** `ELIMINAR_JOGADOR`, `DECLARAR_VENCEDOR_PARTIDA`, `REMOVER_JOGADOR` e `PASSAR_LIDERANCA`.
  - Eliminar ou remover conta como sair da rodada: se for a vez do jogador, ela passa adiante, com prazo novo; se sobrar um só ativo, em qualquer fase da rodada, ele vence na hora (APO-09); se sobrar um só não eliminado, ele vence a partida (ELI-01, ELI-06).
  - `PASSAR_LIDERANCA` para quem está desconectado, ou não tem assento, é recusado com um código de erro próprio (LID-03).
  - Remover e passar a liderança valem também no lobby.

### E-47 · Pipeline de sprites e densidade de pixel

- **Status:** concluída ([PR #16](https://github.com/enzomurayama/pixel-pot/pull/16); conferida pelo dono em 25/12/2026).
- **Regras:** VIS-01, VIS-02, VIS-04, VIS-07
- **Escopo:** a base de toda a arte do jogo. O motivo e as alternativas estão no [ADR-0001](adr/0001-sprites-em-png-com-cores-chave.md); o contrato do PNG, as cores-chave, as molduras e as tiras de animação, no [LEIA-ME da arte](../apps/pixel-pot/src/client/arte/LEIA-ME.md); os tamanhos na tela, nas seções 3 e 4 do guia visual. O que mais ficou decidido:
  1. **Gerador:** um plugin local do Vite, no `dev` e no `build`, valida os PNGs, troca as cores e junta os sprites num atlas PNG (as molduras e os ladrilhos são imagens à parte), com 2 pixels transparentes entre os sprites, para um vizinho nunca vazar na borda ao ampliar. Ele publica um manifesto tipado (`virtual:sprites`): um nome de sprite que não existe vira erro de tipo. As saídas não vão para o git.
  2. **Leitura crua:** os pixels são lidos ignorando o perfil de cor (os chunks `iCCP`, `gAMA` e `sRGB`), e a saída sai sem esses chunks, para nenhum navegador "corrigir" as cores. A semitransparência é proibida porque borra a borda na ampliação.
  3. **Margem:** o desenho fica dentro do bloco, e a margem transparente faz parte do sprite, para todos alinharem igual. O aro de ouro da vez é um sprite à parte, por cima do medalhão, para não dobrar as variações. As listras da ficha são marfim, e vermelhas na ficha branca.
  4. **Tamanho do pixel da arte (`--u`):** vale `k / devicePixelRatio` px CSS, com `k = round(alvo × devicePixelRatio)`, sendo o alvo o tamanho do ponto de quebra (2, 3 ou 4 px). Exemplos: densidade 2,625 (Android comum), k = 5 e u = 1,905 px; densidade 3, k = 6 e u = 2 px; Windows a 125% no alvo 4, k = 5 e u = 4 px. É calculado antes da primeira pintura e recalculado quando muda o ponto de quebra ou a densidade (zoom do navegador, outro monitor). Sem JavaScript, vale o `--u` fixo do CSS.
  5. **Zoom de pinça:** não muda a densidade e fica de fora. Quem amplia aceita o borrado, e a acessibilidade vem antes.
  6. **Encaixe na grade do aparelho:** um sprite centrado numa caixa de largura ímpar começaria em meio pixel do aparelho e sairia com uma coluna mais larga. O `<Sprite>` e a `<Moldura>` leem a própria posição depois do layout e desfazem a sobra com uma margem, em lote, num só `requestAnimationFrame`.
  7. **Componentes:** o `<Sprite>` tem tamanho fixo em `--u`, sem salto de layout enquanto o atlas carrega, e leva `role="img"` e um rótulo quando tem significado; senão, `aria-hidden`.
  8. **Letras da arte:** A a Z, 0 a 9 e as maiúsculas acentuadas do português (Á, Â, Ã, À, É, Ê, Í, Ó, Ô, Õ, Ú, Ç). A inicial do medalhão é o primeiro grafema do apelido (`Intl.Segmenter`), em maiúscula. Sem sprite para ele, o acento é tirado; se ainda faltar (emoji, símbolo, outro alfabeto), entra uma estrela.
  9. **Texto:** os tamanhos do tema têm o pixel da fonte inteiro em pixels do aparelho, pela mesma conta do `--u`: `tamanho = 9,333 × round(f × devicePixelRatio) / devicePixelRatio`, com o `f` (pixels CSS por pixel da fonte) de cada token.
  10. **Regras para toda a arte:** nenhum sprite ampliado por `transform: scale`, `zoom` ou largura em porcentagem; `forced-color-adjust: none`, para o alto contraste do Windows não apagar as molduras e os fundos; o atlas é carregado cedo (`<link rel="preload">`).
  11. **Teste de nitidez** (`e2e/nitidez.spec.ts`): uma página fora do build de produção, `/nitidez/`, com um sprite xadrez e uma moldura em posições propositalmente quebradas. O teste lê o print em pixels do aparelho e confere que toda casa do xadrez tem exatamente k×k pixels, nas densidades 1, 2, 2,625 e 3, em 4 viewports (celular em pé e deitado, tablet e notebook), no Chromium e, por causa do iPhone, no WebKit.

### E-13 · Tema final, configuração da sala e começar jogo

- **Status:** concluída ([PR #17](https://github.com/enzomurayama/pixel-pot/pull/17); conferida pelo dono em 25/12/2026).
- **Regras:** SALA-04, SALA-05, SALA-06, SALA-11, SALA-15 (sem o custo da votação), CONF-02, CONF-03, CONF-04, VIS-02, VIS-04, VIS-07
- **Escopo:** as telas no tema final, o formulário da sala e "Começar jogo".
  - O modal de confirmação é um só para todas as telas. Ele guarda a `versao` da visão de quando abriu e a manda no comando: com a versão do envio, um modal antigo seria aceito (CONF-04).

### E-49 · Mesa na tela

- **Status:** concluída ([PR #18](https://github.com/enzomurayama/pixel-pot/pull/18); conferida pelo dono em 25/12/2026).
- **Regras:** ORD-01, APO-11, VIS-01, VIS-02, VIS-04, VIS-07
- **Escopo:** a mesa Feltro do guia visual (seções 4, 5 e 8 do guia visual). Um teste com 10 jogadores de apelidos de 12 caracteres confere que a página não rola em 360×640, em 640×360, no tablet e no notebook.

### E-15 · Apostas na tela

- **Status:** concluída ([PR #19](https://github.com/enzomurayama/pixel-pot/pull/19); conferida pelo dono em 25/12/2026).
- **Regras:** APO-03, APO-07, APO-10, APO-12, VEN-05, CONF-02, CONF-03, CONF-04
- **Escopo:** as ações na sua vez, com o modal e o saldo depois, e o lembrete de distribuir as cartas. O aumento é sempre mostrado pelo novo total: o modal diz "Aumentar para 50" no título e no botão, e também quanto sai do saldo agora ("Você paga 30").

### E-17 · Liquidação na tela

- **Status:** concluída ([PR #20](https://github.com/enzomurayama/pixel-pot/pull/20); conferida pelo dono em 25/12/2026).
- **Regras:** VEN-01, VEN-02, VEN-03, VEN-04, VEN-06, VEN-07, APO-09, ELI-01, ELI-05, ELI-08, LID-01, SALA-14, CONF-02, CONF-03, CONF-04, VIS-07
- **Escopo:** iniciar a rodada real, declarar os vencedores, anular, o resultado (também na vitória automática), o `FIM` e a nova partida. Quem foi eliminado aparece em cinza e vê a mesa sem ações; o líder eliminado mantém os controles da rodada.

### E-19 · Prazo do turno e alarme

- **Status:** concluída ([PR #21](https://github.com/enzomurayama/pixel-pot/pull/21); conferida pelo dono em 25/12/2026).
- **Regras:** ARQ-08, INA-01, INA-03, SALA-13, CONF-04 (`idComando`)
- **Escopo:** o alarme único, a limpeza da sala depois de 1 h sem atividade e o contador na tela, que fecha o modal aberto quando o tempo acaba.
  - Só os comandos dos jogadores contam como atividade. Se o `TEMPO_ESGOTADO` contasse, uma partida abandonada, em que os turnos expiram um depois do outro, nunca seria apagada.
  - O servidor gera o `idComando` dos comandos do sistema.
  - A mensagem da visão leva a hora do servidor, para o contador não depender do relógio do celular.

### E-21 · Controles do líder na tela

- **Status:** concluída ([PR #22](https://github.com/enzomurayama/pixel-pot/pull/22); conferida pelo dono em 25/12/2026).
- **Regras:** ELI-05, ELI-06, ELI-07, INA-04, LID-01, LID-03, CONF-02, CONF-03, CONF-04, VIS-07
- **Escopo:** o menu do líder (eliminar, declarar o vencedor da partida, remover, passar a liderança), também no lobby para remover e passar a liderança, e as telas de espectador e de líder eliminado.

### E-22 · Partida de teste 1

- **Status:** concluída em 25/12/2026 (Sem PR, dono), na partida com os amigos; os ajustes estão na E-50.

### E-50 · Ajustes da partida de teste 1

- **Status:** concluída ([PR #23](https://github.com/enzomurayama/pixel-pot/pull/23); conferida pelo dono em 25/12/2026).
- **Regras:** APO-11, VEN-05, SALA-14, SALA-16, VIS-02, VIS-04
- **Escopo:** pedidos do dono depois da partida:
  - **Ante:** a cobrança automática confundia quem não a via. Na primeira rodada, um modal próprio diz quanto cada um pagou, o saldo antes e depois e lembra das cartas (VEN-05); nas outras, isso vem no modal do resultado da rodada anterior.
  - **Inicial do medalhão:** menor em relação à ficha, num alfabeto redesenhado, sem ampliar nem reduzir sprite.
  - **Fim da partida:** o botão do líder diz que leva ao lobby, e os outros veem que é o líder quem leva a sala de volta (SALA-14).
  - **Sair da sala:** o botão no canto da tela, com modal (SALA-16).

---

## Marco 3: Mesa robusta

Ao fim dele: a mesa não trava com celular bloqueado, líder sumido ou aparelho trocado. Vem antes dos aprimoramentos porque o `VOTO_DUPLO` depende da votação e porque a partida de teste que calibra os preços rende mais numa mesa que não trava.

### E-23 · Votação no `engine`

- **Status:** concluída ([PR #25](https://github.com/enzomurayama/pixel-pot/pull/25)).
- **Regras:** INA-02, SALA-10, SALA-15 (custo da votação), CONF-03 (pré-visualização), CONF-04 (`VOTAR`)
- **Escopo:** `ABRIR_VOTACAO`, `VOTAR` e o custo da votação.
  - Cada votação tem um identificador, que vai no `VOTAR`: ele é aceito com uma `versao` antiga enquanto aquela votação estiver aberta, e recusado se for de outra (CONF-04).
  - O prazo da votação entra no `proximoPrazo` no lugar do prazo do turno, que fica pausado.
  - A visão traz a votação aberta (o alvo, o prazo, se quem vê é eleitor e se já votou) e o resultado da última, sem os votos nem o nome de quem abriu. Uma pré-visualização dá o saldo depois de abrir, ou o motivo de não poder.

### E-24 · Votação na tela

- **Status:** concluída ([PR #26](https://github.com/enzomurayama/pixel-pot/pull/26); conferida pelo dono em 25/12/2026).
- **Regras:** INA-02, SALA-10, CONF-02, CONF-03, CONF-04
- **Escopo:** abrir, votar, o turno pausado, o contador dos 20 s e o resultado, sem mostrar os votos. Quem não pode abrir vê o motivo (saldo que não cobre o teto, ou uma votação já feita neste turno). O modal de votar continua aberto e válido quando os outros votam, e fecha quando a votação acaba.

### E-25 · Presença e liderança no `engine`

- **Status:** concluída ([PR #27](https://github.com/enzomurayama/pixel-pot/pull/27)).
- **Regras:** INA-05 (apostas), LID-02, ARQ-08, ARQ-09 (parte do `engine`), CONF-04 (presença)
- **Escopo:** o turno de 10 s de quem caiu, o `LIDER_OFFLINE`, o `ASSUMIR_LIDERANCA` e a verificação de presença.
  - O prazo curto vale também quando o turno continua depois de uma votação.
  - Uma verificação de presença que não muda nada não gera evento no log.
  - O `ASSUMIR_LIDERANCA` é recusado se o líder já voltou.
  - O `proximoPrazo` diz também qual comando do sistema cada prazo gera, e o servidor o aplica sem conhecer as regras.

### E-26 · Presença por ping

- **Status:** concluída ([PR #28](https://github.com/enzomurayama/pixel-pot/pull/28); conferida pelo dono em 25/12/2026).
- **Regras:** ARQ-09, INA-05, LID-02
- **Escopo:** o ping e a verificação de 30 s no servidor (ARQ-09), o indicador de offline e o botão "assumir liderança" na tela.
  - Uma mudança de presença chega às telas sem um comando de jogador e não fecha nem invalida um modal aberto.
  - Uma queda pode levar até 60 s para ser notada: 30 s sem ping, mais a espera pela próxima verificação. Para testar à mão, use o tempo de turno em 180 s.

### E-27 · Reatribuir assento

- **Status:** concluída ([PR #29](https://github.com/enzomurayama/pixel-pot/pull/29); conferida pelo dono em 25/12/2026).
- **Regras:** SALA-09, CONF-02, ARQ-11, ARQ-12
- **Escopo:** o `REATRIBUIR_ASSENTO`, só do servidor: um código de uso único em `sessoes`, no link `/s/<id>#r=<codigo>`. O código vai no fragmento, que não chega ao servidor nem aos logs, e é consumido pelo `RECONECTAR`.
  - O código só vai para o líder que o pediu, e nunca para o log de eventos.
  - Um código usado, anulado ou que não existe tem uma mensagem própria.
  - Se a tabela `sessoes` mudar, a `VERSAO_ESQUEMA` sobe, mesmo com o `Estado` igual, para as salas antigas expirarem em vez de quebrar.

---

## Marco 4: Aprimoramentos do catálogo

Ao fim dele: o twist jogável, com o catálogo pré-definido. O sigilo sai pela visão de cada conexão, sem nada novo no servidor.

### E-28 · Catálogo no `engine`

- **Status:** concluída ([PR #31](https://github.com/enzomurayama/pixel-pot/pull/31)).
- **Regras:** ARQ-05, APR-06, APR-08, CAT-01 a CAT-13, PERS-01, PERS-05, PERS-06, PERS-08, PERS-12, VEN-07 (preços)
- **Escopo:** o aprimoramento como dado, os 13 itens de fábrica, o liga e desliga, a lista congelada na partida e o preço em múltiplos do mínimo.

### E-29 · Catálogo no lobby

- **Status:** concluída ([PR #32](https://github.com/enzomurayama/pixel-pot/pull/32); conferida pelo dono em 25/12/2026).
- **Regras:** PERS-01, PERS-05, PERS-06, PERS-12, CONF-02
- **Escopo:** a lista com o liga e desliga, o preço como "2x = 20" e o resumo dos ativos no modal de começar o jogo.

### E-30 · Fase de compras no `engine`

- **Status:** concluída ([PR #33](https://github.com/enzomurayama/pixel-pot/pull/33)).
- **Regras:** APR-01, APR-04, APR-05, APR-09, APR-11, APR-15, APR-16 (alvo na compra), APR-18, INA-01 (compras), INA-05 (compras), CONF-03 (antes da revelação), CONF-04 (compras)
- **Escopo:** a fase de compras simultânea, o sigilo nas visões, a revelação e a lista de efeitos físicos a cumprir.
  - Cada fase de compras tem um identificador, que vai no `COMPRAR` e no `NAO_COMPRAR`: eles são aceitos com uma `versao` antiga enquanto aquela fase estiver aberta (CONF-04). O alvo "um jogador" nunca é o próprio comprador (APR-02).
  - O teto (APO-07) e o prazo do primeiro turno são calculados quando a fase de compras fecha.
  - Um comando de presença pode fechar a fase (INA-05). Nesse caso, a `versao` sobe, o evento vai para o log e todos recebem a visão nova, ao contrário das outras mudanças de presença.
  - Quem sai da sala, é removido ou é eliminado durante as compras deixa de ser esperado.
  - A propriedade do sigilo: duas partidas que só diferem nas compras alheias dão a mesma visão até a revelação, menos o teto, o vazamento aceito na APR-09.

### E-31 · Fase de compras na tela

- **Status:** concluída ([PR #34](https://github.com/enzomurayama/pixel-pot/pull/34); conferida pelo dono em 25/12/2026).
- **Regras:** APR-04, APR-09, APR-11, APR-15, CONF-02, CONF-03, CONF-04, VIS-02
- **Escopo:** a loja, o alvo, a revelação e a lista "efeitos a cumprir". O modal de compra continua aberto e válido quando os outros escolhem, e fecha quando a fase acaba. Antes da revelação, os modais que mostram o saldo dos outros levam o aviso "sem contar as compras secretas" (CONF-03).

### E-32 · Resolução das compras no `engine`

- **Status:** concluída ([PR #35](https://github.com/enzomurayama/pixel-pot/pull/35)).
- **Regras:** EFE-03, EFE-04, EFE-05, EFE-06, EFE-07, EFE-08, EFE-09, EFE-11, EFE-12, APR-02, APR-10, APR-14, APR-16, APR-17
- **Escopo:** a resolução ao fechar a fase de compras, na ordem da EFE-08, também para os efeitos físicos: a lista a cumprir sai com quem participa de cada um, sem os anulados e sem os repetidos (APR-14, APR-15).
  - O peso do voto duplo é fixado na abertura da votação, como os eleitores (INA-02).
  - A visão avisa em privado quem está com o aumento bloqueado, sem dizer quem comprou. A revelação diz o que aconteceu com cada compra (valeu, anulada, refletida, sabotada, sem efeito).
  - Antes da revelação, a visão do sabotado é igual à de quem não foi (EFE-09), também na votação.

### E-33 · Efeitos na liquidação no `engine`

- **Status:** concluída ([PR #36](https://github.com/enzomurayama/pixel-pot/pull/36)).
- **Regras:** EFE-01, EFE-02, EFE-10, APR-12, APR-13, VEN-07 (efeitos)
- **Escopo:** o seguro e o bônus de vitória, na ordem completa da APR-13.
  - O bônus vale também na vitória automática (EFE-10); o seguro não, porque não sobra nenhum perdedor (glossário).
  - O resultado da rodada separa a parte do pote, o seguro e o bônus de cada um, e as pré-visualizações de declarar os vencedores já contam os dois.

### E-34 · Efeitos na tela

- **Status:** concluída ([PR #37](https://github.com/enzomurayama/pixel-pot/pull/37); conferida pelo dono em 25/12/2026).
- **Regras:** APR-10, EFE-01, EFE-02, EFE-03, EFE-04, EFE-05, EFE-06, EFE-07, EFE-11
- **Escopo:** o visual dos efeitos da E-32 e da E-33. Antes da revelação, a tela diz "você comprou", e não que o efeito está valendo (EFE-09). Desde esta etapa, uma sala nova começa com o catálogo ligado (PERS-01), e um teste que não trata de compras precisa desligá-lo.

### E-35 · Histórico da partida

- **Status:** concluída ([PR #38](https://github.com/enzomurayama/pixel-pot/pull/38); conferida pelo dono em 25/12/2026).
- **Regras:** ARQ-04, ARQ-07, APR-09, APR-15
- **Escopo:** o `historico` público no `Estado`, filtrado pela visão e limitado às últimas 20 rodadas, e a gaveta na tela. A tabela `eventos` fica só para depurar: o log cru vazaria os `COMPRAR` secretos.

### E-36 · Partida de teste 2

- **Status:** concluída em 25/12/2026 (Sem PR, dono), na partida com os amigos: nenhum bug encontrado, os preços do catálogo ficam como estão por enquanto, e nada muda.
- **Regras:** CAT-01 a CAT-13

---

## Marco 5: Personalizados

Ao fim dele: o líder cria os próprios aprimoramentos.

### E-37 · Personalizados no `engine`

- **Status:** concluída ([PR #43](https://github.com/enzomurayama/pixel-pot/pull/43)).
- **Regras:** PERS-02, PERS-03, PERS-04, PERS-05, PERS-06, PERS-07, PERS-09, PERS-10, PERS-11, APR-15, APR-19
- **Escopo:** os personalizados dentro do `CONFIGURAR_SALA`: criar, editar e excluir são a mesma mudança da lista, só no lobby.
  - Toda busca de um aprimoramento pelo id olha o catálogo **e** os personalizados da sala. Nas listas, os personalizados vêm depois do catálogo, na ordem em que foram criados (APR-15).
  - O limite de tamanho da mensagem no servidor comporta a configuração mais longa possível: um teste aceita 20 personalizados com os textos no limite.

### E-38 · Personalizados na tela

- **Status:** concluída ([PR #44](https://github.com/enzomurayama/pixel-pot/pull/44); conferência do dono pendente: o formulário no celular com o teclado aberto, a lista com 13 oficiais e 20 personalizados numa tela pequena, e os personalizados fáceis de distinguir dos oficiais).
- **Regras:** PERS-02, PERS-03, PERS-05, PERS-06, PERS-07, PERS-09, PERS-10, PERS-11, PERS-12, APR-19
- **Escopo:** o formulário e o personalizado, com o ícone e a descrição, em todo lugar que mostra um oficial. Um teste confere que um nome ou uma descrição com HTML aparece como texto.

### E-51 · Aposta com o ante

- **Status:** concluída ([PR #45](https://github.com/enzomurayama/pixel-pot/pull/45); conferência do dono pendente: numa rodada com aumentos, o valor ao lado da ficha é o que saiu do saldo).
- **Regras:** APO-13, APO-07, APO-11, APO-12, CONF-03
- **Escopo:** pedido do dono: a aposta ao lado da ficha não contava o ante e ficava menor que o dinheiro que saiu do saldo. A mudança é só na tela; o `engine` continua a contar o ante à parte.

### E-52 · O contador junto de quem age

- **Status:** concluída ([PR #46](https://github.com/enzomurayama/pixel-pot/pull/46); conferência do dono pendente: com os amigos, ninguém confunde o tempo do outro com o próprio).
- **Regras:** INA-06, INA-01, INA-02, INA-03, APR-04, VIS-02
- **Escopo:** pedido do dono: o contador no cartão de todos confundia quem não tinha a vez. O dono delegou a decisão, que está na INA-06.

### E-53 · Manual do jogo no lobby

- **Status:** concluída ([PR #47](https://github.com/enzomurayama/pixel-pot/pull/47); conferência do dono pendente: o texto do manual está certo e fácil de ler no celular).
- **Regras:** SALA-17, VIS-02
- **Escopo:** pedido do dono: as regras em linguagem de quem joga, com os números da sala.
- **Fora:** abrir o manual durante a partida; regras de jogos de cartas.

---

## Marco 6: Acabamento

Ao fim dele: o MVP no ar. O agente gera a arte com `codixel` e `pixelfx`, seguindo o [guia visual](guia-visual.md) e o contrato da E-47; o dono revisa no celular e pede ajustes. Cada etapa é conferida à mão num Android e num iPhone, além do `check`. Não há partida de teste 3, porque o Acabamento não muda regra.

### E-39 · Revisão das skills `pixelfx` e `codixel`

- **Status:** concluída em 27/12/2026 (Sem PR, agente com o aval do dono), sem nada malicioso encontrado.
- **Escopo:** as duas skills ficam só neste projeto, em `.claude/skills/`, fora do git, e não vão para o repositório de skills. As cópias locais estão sem a seção do `pixelfx` que oferecia publicar o jogo e instalar o programa do Patch, e sem a galeria. Elas saem de `.claude/skills/` só depois que o dono aprovar a arte da E-42 e da E-43.
- **Fora:** `pixel-art-animator` e `css-animation-skill`.

### E-40 · Protótipo dos sons

- **Status:** concluída em 28/12/2026 (Protótipo); a branch `prototype/sounds` segue no GitHub, sem PR.
- **Regras:** VIS-04, VIS-05
- **Escopo:** os candidatos feitos no jsfxr para cada um dos 13 sons. O dono escolheu, e a tabela está na VIS-05. Para trocar um som, troca-se o arquivo dele na tabela do `tocarSom`.

### E-41 · Ícones e molduras

- **Status:** concluída ([PR #54](https://github.com/enzomurayama/pixel-pot/pull/54); conferência do dono pendente: num Android e num iPhone, os ícones e as duas molduras).
- **Regras:** VIS-01, VIS-02, VIS-04, PERS-10, PERS-11
- **Escopo:** os 13 ícones dos oficiais, os 10 genéricos e as duas molduras (seção 8 do guia visual). Os genéricos são separados dos oficiais, para um personalizado nunca parecer oficial, e não incluem a chave do líder nem a moeda do pote.

### E-42 · Animações da mesa

- **Status:** concluída ([PR #57](https://github.com/enzomurayama/pixel-pot/pull/57); conferência do dono pendente: num Android intermediário, uma rodada sem engasgo visível, a opção de menos movimento e a arte da ficha, da moeda e da explosão).
- **Regras:** VIS-01, VIS-02, VIS-03
- **Escopo:** a ficha girando, a moeda do pote, a explosão de efeito e os deslocamentos com o Motion. Os deslocamentos andam em pixels inteiros da arte (múltiplos de `--u`), para ela não borrar no meio do caminho.
- **Fora, por decisão:** avatares e cartas animadas, porque o baralho é real.

### E-43 · Efeitos do jogo

- **Status:** concluída ([PR #58](https://github.com/enzomurayama/pixel-pot/pull/58); conferência do dono pendente: num Android intermediário, uma rodada sem engasgo visível, e o piscar da vitória, o tremor da eliminação e as faíscas).
- **Regras:** VIS-02
- **Escopo:** o piscar da vitória, o tremor da eliminação e as faíscas da revelação e do pote. Com "reduzir movimento" ligado, sem tremor nem partículas, só fade.

### E-44 · Sons

- **Status:** concluída ([PR #59](https://github.com/enzomurayama/pixel-pot/pull/59); conferência do dono pendente: ouvir os sons em dois celulares e, no iPhone, depois do primeiro toque; conferir o botão e o espaço dele).
- **Regras:** VIS-02, VIS-04, VIS-05
- **Escopo:** o Howler, a tabela do `tocarSom` e o botão de som. O áudio destrava no primeiro toque. Quem ouve cada som:

  | Som | Quem ouve |
  |---|---|
  | A ação de alguém: `aposta`, `passar`, `sair`, `compra`, `erro` | Só o celular de quem agiu |
  | Só para você: `sua-vez`, `prazo-acabando` | Só o do jogador da vez |
  | Os eventos da mesa: `revelacao`, `efeito`, `votacao`, `vitoria-rodada`, `eliminacao`, `vitoria-partida` | Todos, também os espectadores e o líder eliminado, que só ouvem estes |

- **Fora:** vibração em "sua vez" (depois do MVP).

### E-45 · Wake Lock

- **Status:** concluída ([PR #60](https://github.com/enzomurayama/pixel-pot/pull/60); conferência do dono pendente: deixar a sala aberta por 5 min num Android e num iPhone).
- **Regras:** — (seção 10 da especificação)
- **Escopo:** o Wake Lock, ativo enquanto a página da sala (`/s/:id`) estiver visível, do lobby ao `FIM`, pedido de novo no `visibilitychange` e, se o aparelho recusou, no próximo toque, sem botão; a tela inicial não o pede.

  É a última etapa: o MVP está no ar quando ela é mesclada.
