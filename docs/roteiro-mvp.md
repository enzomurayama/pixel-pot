# Pixel Pot: roteiro de implementação do MVP

| Campo | Valor |
|---|---|
| Projeto | Pixel Pot (`pixel-pot`) |
| Endereço | <https://pixel-pot.enzomurayama.workers.dev> |
| Regras | [Especificação do projeto](especificacao-projeto.md) |
| Decisões por trás deste roteiro | [Mapa do roteiro](../.scratch/roteiro-mvp/map.md) e os tickets dele |
| Última revisão | 27/12/2026 |

Este roteiro é a lista ordenada de etapas até o MVP do Pixel Pot no ar. O MVP é a especificação inteira: todas as regras da seção 6, a arquitetura da seção 9, o visual final da seção 11 e o Wake Lock da seção 10. Ficam de fora só o que a própria especificação deixa para depois: potes paralelos (APO-07), limite de criação de salas por IP (seção 10.1), domínio próprio (D-8) e vibração em "sua vez" (VIS-02).

A especificação continua sendo a fonte da verdade: as regras da seção 6 prevalecem sobre este roteiro. Se uma etapa contrariar uma regra, vale a regra.

---

## 1. Termos

Estes termos são do processo, não do jogo, e por isso não vão para o glossário.

- **Roteiro:** este arquivo.
- **Etapa:** uma unidade do roteiro, com um ID `E-xx`. Cite sempre o ID (`E-14`), para não confundir com as fases da rodada (glossário), que a especificação às vezes também chama de "etapa".
- **Marco:** um grupo de etapas que termina com algo jogável ou visível no deploy. São seis, na seção 4.
- **Partida de teste:** etapa Sem PR do dono no fim de um marco jogável: jogar uma partida real com os amigos no deploy e registrar o que muda.

## 2. Como funcionam as etapas

### 2.1 IDs e ordem

- Cada etapa tem um ID estável, que nunca é renumerado, como as regras da especificação. Uma etapa removida continua no arquivo, marcada como removida; uma etapa nova ganha o próximo número livre (`E-46`, `E-47`…) e entra na posição em que deve ser feita.
- A ordem do arquivo é a ordem sugerida de execução. Quem manda é o campo **Depende de**: uma etapa pode começar quando todas as etapas de que depende estiverem concluídas, e várias podem correr em paralelo.
- Os marcos não são barreiras: uma etapa de um marco pode começar antes de o anterior terminar. As exceções são as partidas de teste: a E-22 bloqueia o Marco 3, e a E-36 bloqueia o Marco 5.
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

### 2.4 Status

- **pendente:** ninguém começou.
- **em andamento:** ao começar, o agente faz na `main` o commit `docs(roteiro): start E-xx`, que muda o Status, e faz o push dele. Esse commit reserva a etapa, para outra sessão não pegar a mesma.
- **concluída:** numa etapa PR, a própria PR muda o Status e põe o link dela. Num Protótipo ou numa etapa Sem PR, quem fez o trabalho muda o Status no commit de documentação que registra o resultado. Nos Marcos 2 a 6, o Status pode trazer "conferência do dono pendente" (seções 2.7 a 2.12), e a etapa conta como concluída para quem depende dela.

### 2.5 Fluxo de uma etapa PR

O passo a passo para os agentes fica em `docs/agents/etapas.md`, criado na E-04. Em resumo:

1. O agente faz o commit `docs(roteiro): start E-xx` na `main`, faz o push dele (o único push do agente) e cria a branch a partir de `origin/main` atualizada.
2. O agente implementa e faz os commits (conventional commits, em inglês), roda `pnpm check` e o `/code-review` e entrega: o nome da branch, o resultado dos dois e o título e o corpo da PR prontos para copiar.
3. O dono faz o push, abre a PR (`gh pr create`, com o modelo `.github/pull_request_template.md`) e a mescla na `main`. O modo de merge é livre: squash, merge commit ou rebase. As branches nunca são apagadas. Exceção: na execução autônoma dos Marcos 2 a 6, o agente faz este passo (seções 2.7 a 2.12).
4. O job `check` roda só na PR, e o merge exige que ele passe. O push na `main` não repete os testes: roda só o job `deploy`, quando a variável `DEPLOY_ENABLED` do repositório é `true`. O dono pausou o deploy em 28/12/2026.

### 2.6 Itens comuns do "Pronto quando"

Cada etapa lista só o que é dela. Além disso, valem sempre:

- **Toda etapa PR:** `pnpm check` passa localmente e no CI, e o Status da etapa está "concluída" neste arquivo.
- **Toda PR do `engine`** (a partir da E-08):
  - a cobertura do `engine` é de pelo menos 90% de linhas e de ramos;
  - toda regra do campo Regras e toda linha da seção 7 da especificação que a etapa cobre tem teste, com o ID no nome (conferido com `grep` na revisão);
  - se o formato do `Estado` mudou, o `VERSAO_ESQUEMA` subiu;
  - se as mensagens mudaram de um jeito que o cliente anterior não entende (uma fase nova, por exemplo), a `VERSAO_PROTOCOLO` subiu;
  - cada comando novo dos jogadores está no `esquemaComandoCliente`, e os campos e as pré-visualizações que o Escopo promete às telas estão na `visaoDoJogador`, no `esquemaVisao` e nas exportações do `engine`. O cliente só tem a visão, então uma pré-visualização é uma função pura sobre a visão, não sobre o `Estado`;
  - cada código de erro novo tem mensagem em português no `Record<CodigoErro, string>` do cliente, se ele já existir (E-11);
  - a partir da E-12, o gerador do fast-check cobre os comandos e os tipos de efeito novos, e as propriedades passam;
  - nenhum `Math.random()`, `Date.now()` ou texto em português dentro do `engine`.
- **Toda PR que mexe no servidor:** testes com o `@cloudflare/vitest-plugin` do que ela toca.
- **Toda PR com tela** (a partir da E-13): nenhuma cor literal nos componentes (`grep`); a arte só entra pelo gerador e pelo `<Sprite>` da E-47, sem sprite em SVG ou em CSS solto; o visual segue o `docs/guia-visual.md`, conferido pelo dono no celular; a tela funciona no celular, no tablet e no notebook (VIS-02), conferida pelo dono no deploy (um tablet pode ser a emulação do navegador) e, a partir da E-46, pelo teste do marco nos três viewports; a seção "How to verify on the deploy" da PR diz o que olhar.
- **Toda etapa que fecha um marco:** o teste de ponta a ponta do marco (seção 3) passa no CI.

### 2.7 Execução autônoma do Marco 2

Decidida pelo dono em 24/12/2026. Vale só para as etapas da E-48 à E-21 e prevalece sobre as seções 2.4 e 2.5 onde divergirem.

- **Fluxo único:** uma etapa por vez, na ordem do arquivo, sem paralelismo: E-48, E-46, E-12, E-14, E-16, E-18, E-20, E-47, E-13, E-49, E-15, E-17, E-19 e E-21. O `engine` vem antes da E-47, para um problema nos sprites não travar as regras do jogo.
- **Entrega pelo agente:** com o `pnpm check` e o `/code-review` resolvidos, o agente faz o push da branch, abre a PR, espera o `check` do CI passar e mescla. Nunca mescla com o `check` vermelho ou pendente, nem contorna o ruleset (`--admin`). A etapa seguinte só começa depois que o `check` e o `deploy` da `main` passarem.
- **Conferência do dono:** os itens que pedem o dono, um aparelho ou o deploy não travam a etapa. Ela fica "concluída (link da PR; conferência do dono pendente: …)", com os itens que faltam, e na PR eles ficam desmarcados. O agente confere antes o que der pelo Playwright e por capturas de tela. O dono confere tudo antes da E-22.
- **Regra de parada:** se uma etapa não passa, ou esbarra em algo que os documentos não decidem, o agente não inventa e não mescla: registra o motivo ou a pergunta no Status ("em andamento (parada: …)"), num commit de documentação na `main`, e segue para a próxima etapa que não dependa dela. Se não houver nenhuma, ou se a `main` quebrar e ele não conseguir consertar, para.
- **Antes de começar, o dono:** instala o WebKit do Playwright e as dependências dele, que pedem senha: `pnpm --filter @pixel-pot/e2e exec playwright install --with-deps webkit`.

### 2.8 Execução autônoma do Marco 3

Decidida pelo dono em 25/12/2026. Vale só para as etapas da E-23 à E-27 e prevalece sobre as seções 2.4 e 2.5 onde divergirem.

- **Fluxo único:** uma etapa por vez, na ordem do arquivo, sem paralelismo: E-23, E-24, E-25, E-26 e E-27.
- **Entrega, conferência do dono e regra de parada:** as da seção 2.7. O agente mescla com merge commit (`gh pr merge --merge`), com o ID da etapa no título. O dono confere os itens pendentes antes da E-36, a próxima partida de teste.
- **Se uma etapa parar:** a E-24, a E-25 e a E-26 dependem da E-23, direta ou indiretamente; a E-27 não depende de nenhuma delas.
- **Visual:** o guia visual não desenha a votação, o indicador de offline nem o link de reatribuição. O agente os compõe com as peças, as cores e as regras do guia, e o dono os confere depois (VIS-06). A falta de um desenho pronto não é motivo de parada.

### 2.9 Execução autônoma do Marco 4

Decidida pelo dono em 25/12/2026. Vale só para as etapas da E-28 à E-35 e prevalece sobre as seções 2.4 e 2.5 onde divergirem.

- **Fluxo único:** uma etapa por vez, na ordem do arquivo, sem paralelismo: E-28, E-29, E-30, E-31, E-32, E-33, E-34 e E-35.
- **Entrega, conferência do dono e regra de parada:** as da seção 2.7. O agente mescla com merge commit (`gh pr merge --merge`), com o ID da etapa no título. O dono confere os itens pendentes antes da E-36.
- **O app no ar entre as etapas:** cada merge vai para o deploy, e o marco só fica completo na E-34. Até lá, uma sala nova começa com o catálogo inteiro **desligado**, e a partida corre sem a fase de compras (PERS-08). A E-34 passa o padrão para ligado (PERS-01).
- **Visual:** o guia visual só desenha a carta de aprimoramento. O agente compõe o resto (a lista, a escolha do alvo, os banners, os avisos, o histórico) com as peças, as cores e as regras do guia, registra a proposta nele, e o dono a confere depois (VIS-06). A falta de um desenho pronto não é motivo de parada.

### 2.10 Execução autônoma do Marco 5

Decidida pelo dono em 26/12/2026. Vale só para a E-37 e a E-38 e prevalece sobre as seções 2.4 e 2.5 onde divergirem.

- **Fluxo único:** uma etapa por vez, na ordem do arquivo: E-37 e E-38. A E-38 depende da E-37: se a E-37 parar, o marco para.
- **Entrega, conferência do dono e regra de parada:** as da seção 2.7. O agente mescla com merge commit (`gh pr merge --merge`), com o ID da etapa no título. O dono confere os itens pendentes antes da E-41.
- **O app no ar entre as etapas:** depois da E-37, ninguém consegue criar um personalizado ainda, e o jogo segue como antes. O formato do estado muda, e as salas abertas expiram no deploy (ARQ-12).
- **Visual:** o guia visual não desenha o formulário, a moldura genérica nem os ícones genéricos. O agente compõe o formulário com as peças, as cores e as regras do guia, desenha a moldura e os ícones provisórios, registra a proposta nele, e o dono a confere depois (VIS-06). A falta de um desenho pronto não é motivo de parada.

### 2.11 Ajustes depois do Marco 5

Pedidos pelo dono em 26/12/2026, junto com a execução do Marco 5. Valem para a E-51, a E-52 e a E-53, nesta ordem, uma por vez, com as regras da seção 2.10: a entrega, a conferência do dono, a regra de parada e o visual. O agente decide como organizar o contador da E-52, por delegação do dono, e registra a decisão na INA-06.

### 2.12 Execução autônoma do Marco 6

Decidida pelo dono em 28/12/2026. Vale para a E-42, a E-43, a E-40, a E-44 e a E-45, nesta ordem, uma por vez, e prevalece sobre as seções 2.4 e 2.5 onde divergirem.

- **Entrega, conferência do dono e regra de parada:** as da seção 2.7. O agente mescla com merge commit (`gh pr merge --merge`), com o ID da etapa no título e só com o `check` da PR verde. O deploy está pausado (seção 2.5), então a etapa seguinte não espera por ele.
- **Visual:** o guia visual não desenha as animações nem os efeitos. O agente os cria pelas regras do guia, registra a proposta nele e deixa capturas para o dono conferir depois (VIS-06). A falta de um desenho pronto não é motivo de parada.
- **Sons provisórios:** exceção à VIS-05. O agente escolhe um candidato para cada um dos 13 sons da E-40, para a E-44 não esperar. O dono ouve os candidatos depois, com os amigos, e troca os que quiser: cada som é um arquivo na tabela do `tocarSom`.
- **Skills de arte:** a `codixel` e a `pixelfx` ficam em `.claude/skills/` até o dono aprovar a arte da E-42 e da E-43, e não são apagadas na E-45.

## 3. Estratégia de testes

- **Camadas:** o `engine` tem testes de exemplo e de propriedade (Vitest e fast-check); o Durable Object é testado no runtime real (`@cloudflare/vitest-plugin`); o ponta a ponta usa o Playwright. O cliente não tem testes de componente: a lógica do store e dos seletores fica em funções testadas com Vitest puro, e as telas ficam com o Playwright.
- **Rastreabilidade:** toda PR do `engine` traz pelo menos um teste de exemplo por regra do campo Regras, com o ID no nome (`describe("APO-07 teto da menor pilha", …)`), e um teste com nome próprio para cada linha da seção 7 que a etapa cobre. Os nomes dos testes ficam em português.
- **Propriedades (fast-check):** entram na E-12, com um gerador de sequências de comandos válidos e três propriedades: o dinheiro total de cada partida é constante (a soma dos saldos e do pote e, a partir da E-20, do dinheiro que saiu do jogo por eliminação manual ou remoção e, a partir da E-23, pelo custo das votações e, a partir da E-30, pelo das compras), nenhum saldo fica negativo (APR-07) e a mesma semente com os mesmos comandos dá o mesmo estado (ARQ-02). Cada PR que acrescenta comandos ou tipos de efeito estende o gerador. A E-30 acrescenta o sigilo (APR-09: a `visaoDoJogador` não vaza compras alheias antes da revelação), e a E-33 troca a do dinheiro por "só o `BONUS_VITORIA` cria dinheiro" (APR-12). São 100 execuções por propriedade no CI, sem rodada noturna; uma falha vira um teste de exemplo fixo, com a semente e o contraexemplo reduzido.
- **Durable Object:** cada PR do servidor testa o que toca: `estado`, `eventos` e `sessoes` na mesma transação (ARQ-11), o estado relido do SQLite depois de recriar a instância (hibernação, T-01), os prazos com `runDurableObjectAlarm()` (ARQ-08), o handshake recusando uma versão incompatível (ARQ-10) e uma `versaoEsquema` desconhecida levando a "esta sala expirou" (ARQ-12). Prazos e tempo são testados só aqui e no `engine`, nunca no Playwright.
- **Ponta a ponta:** o Playwright roda no CI dentro do job `check`, contra o build local (o `workerd` do plugin de Vite), bloqueando o merge; só no Chromium (o teste de nitidez da E-47 roda também no WebKit), com vários contextos e o viewport de celular; a partir da E-46, os testes de marco rodam também nos viewports de tablet e de notebook. Não há teste contra o deploy: as partidas de teste fazem esse papel. Há um teste por marco, escrito na etapa que fecha o marco e mantido verde por todas as seguintes. O do Marco 2 (`e2e/marco-2.spec.ts`) começa na E-13 e cresce a cada etapa de tela, até a E-21; o do Marco 3 (`e2e/marco-3.spec.ts`) começa na E-24 e cresce na E-26 e na E-27; o do Marco 4 (`e2e/marco-4.spec.ts`) começa na E-31 e cresce na E-34 e na E-35; o do Marco 5 (`e2e/marco-5.spec.ts`) é todo da E-38. Os testes dos Marcos 1 a 3 jogam com o catálogo desligado:

  | Marco | Teste | Etapa |
  |---|---|---|
  | 1. Esqueleto no ar | Dois contextos: criar a sala, entrar com o apelido, ver o lobby | E-11 |
  | 2. Mesa jogável | Três jogadores, partida sem aprimoramentos até o vencedor, passando pelo modal de confirmação (CONF-02) | E-21 |
  | 3. Mesa robusta | Uma votação que todos votam tira o alvo da rodada (INA-02); recarregar mantém o assento (token), e a reatribuição por link de uso único funciona (SALA-09) | E-27 |
  | 4. Aprimoramentos do catálogo | Rodada com compra secreta: o outro contexto só a vê na revelação (APR-09); um efeito age nas apostas e outro na liquidação; o histórico mostra a rodada | E-35 |
  | 5. Personalizados | O líder cria um físico e um financeiro, edita um deles e exclui um terceiro; os dois são comprados e aparecem, com a descrição, na revelação e no histórico | E-38 |
  | 6. Acabamento | Nenhum novo; Wake Lock conferido à mão num Android e num iPhone | E-45 |

- **Cobertura (Istanbul):** o `engine` exige 90% de linhas e de ramos no CI a partir da E-08; o servidor e o cliente só geram o relatório, sem mínimo.
- **Cada ferramenta entra com o primeiro teste que a usa:** Vitest e o job `check` na E-02, o `@cloudflare/vitest-plugin` na E-09, o Playwright na E-11, o fast-check na E-12, os viewports de tablet e de notebook na E-46 e o WebKit, só no teste de nitidez, na E-47.
- **Regressões:** toda correção de bug traz um teste que falhava antes dela. Os bugs de uma partida de teste viram etapas novas deste roteiro, com esse teste no "Pronto quando". Etapas Sem PR, Protótipo e de documentação não exigem testes.

## 4. Visão geral

| Marco | Ao fim dele | Etapas | Fecha com |
|---|---|---|---|
| 1. Esqueleto no ar | Criar a sala, entrar com o apelido e ver o lobby em tempo real, no `workers.dev` | E-01 a E-11 | E-11 |
| 2. Mesa jogável | Uma partida completa sem aprimoramentos | E-12 a E-22 e E-46 a E-50 | E-22 (partida de teste 1) |
| 3. Mesa robusta | A mesa não trava com celular bloqueado, líder sumido ou aparelho trocado | E-23 a E-27 | E-27 |
| 4. Aprimoramentos do catálogo | O twist jogável | E-28 a E-36 | E-36 (partida de teste 2) |
| 5. Personalizados | O líder cria os próprios aprimoramentos | E-37 e E-38, com os ajustes da E-51 à E-53 | E-38 |
| 6. Acabamento | O MVP no ar | E-39 a E-45 | E-45 |

As etapas do `engine` formam uma fila: cada uma depende da anterior, porque todas mexem no `Estado`, no esquema Zod e no gerador do fast-check. As etapas de servidor e de interface correm ao lado dessa fila, cada uma depois da etapa do `engine` que lhe dá os comandos.

**Regras sem etapa própria:** CONF-01 (não existe desfazer) e ELI-04 (sem limite de rodadas nem de tempo) são ausências, sem código a escrever. APR-03 ("quanto mais caro, maior o efeito") e o risco de design da seção 6.6 orientam os preços do catálogo, revistos na E-36. A VIS-06 (design aberto a ajustes) é uma regra de processo, sem código. A APO-08 foi removida. Toda outra regra das seções 6, 9 e 11 aparece no campo Regras de pelo menos uma etapa.

---

## Marco 1: Esqueleto no ar

Ao fim dele: criar a sala, entrar com o apelido e ver o lobby em tempo real, no `workers.dev`, passando por todas as camadas (`engine`, Durable Object, PartyServer, WebSocket e Zustand), com o tema provisório. O risco da stack está na integração, por isso ela vem antes das regras.

**Concluído em 24/12/2026**, com a E-06.

### E-01 · Ferramentas locais

- **Tipo:** Sem PR
- **Responsável:** dono
- **Depende de:** —
- **Regras:** —
- **Escopo:**
  - `nvm install 26` e `nvm alias default 26`.
  - `npm install -g pnpm`, porque o Node 25 em diante não traz o Corepack. O pnpm passa a seguir sozinho o `packageManager` do repositório.
  - Instalar o `gh` e rodar `gh auth login`. O `gh` serve para abrir a PR com o título e o corpo entregues pelo agente (`gh pr create --title … --body-file …`), para conferir a etapa seguinte por comando e para o agente ler o CI (`gh run view`).
- **Fora:** conta da Cloudflare e configurações do repositório (E-03).
- **Pronto quando**, num terminal novo:
  - `node -v` começa com `v26`;
  - `pnpm -v` responde;
  - `gh auth status` mostra a conta.
- **Status:** concluída (conferida em 23/12/2026 num terminal novo: Node v26.15.1, pnpm 12.30.1 e `gh` autenticado)

### E-02 · Esqueleto do monorepo

- **Tipo:** PR
- **Branch:** `chore/monorepo-skeleton` (PR `chore: monorepo skeleton (E-02)`)
- **Depende de:** E-01
- **Regras:** —
- **Escopo:** um esqueleto que roda, sem Durable Object.
  - **Raiz:** `pnpm-workspace.yaml` com `engineStrict: true` (o `pnpm install` falha com Node < 26), `packageManager` travado, `engines: ">=26"`, `.nvmrc`, `biome.json` com os padrões do Biome 2 sem ajustes, `LICENSE` MIT ("Copyright (c) 2026 Enzo Murayama"), o `README.md` (que já existe, com a descrição do app e o setup local) atualizado: sai o aviso de que os comandos ainda não funcionam, e a licença passa a apontar para o `LICENSE`, `.github/pull_request_template.md` e `.gitignore` (`node_modules`, `dist`, `.wrangler`, `coverage`, `.env*`, `.dev.vars`, `.claude/worktrees/` e `.claude/settings.local.json`). O `.scratch/` continua versionado. Sem Dependabot nem Renovate.
  - **Modelo de PR:** o ID e o título da etapa, com link para este roteiro; as regras cobertas; o "Pronto quando" da etapa como checklist; uma seção "How to verify on the deploy". Em inglês.
  - **TypeScript:** `tsconfig.base.json` herdado pelos pacotes, com `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `"module": "preserve"` e `"moduleResolution": "bundler"`.
  - **`packages/engine`** como código-fonte (`"exports": { ".": "./src/index.ts" }`, sem build próprio), exportando só `VERSAO_PROTOCOLO = 1` (ARQ-10).
  - **`apps/pixel-pot`** com o `@cloudflare/vite-plugin` 2.x e o `cloudflare.config.ts` (nome `pixel-pot`, `compatibility_date` do dia, assets do cliente, `observability` ligado). Um Worker serve os assets e responde `GET /api/saude` com `{ ok: true, versaoProtocolo }`. Uma página React mostra "Pixel Pot", a versão do protocolo vinda da API e um texto de "em construção", já com o `tema.css` (`@theme` do Tailwind 4 com as variáveis provisórias `mesa`, `texto`, `destaque` e a fonte do sistema, usadas só pelos nomes, VIS-04). Sem roteador e sem fallback de SPA.
  - **Testes:** um `vitest.config.ts` na raiz com `projects` e um único teste em Vitest puro, que chama o `fetch` do Worker com `new Request(".../api/saude")`.
  - **`pnpm check`:** `biome ci .`, `tsc --noEmit` em cada pacote, `vitest run` e o `vite build` do app.
  - **CI (`.github/workflows/ci.yml`):** job `check` (setup do pnpm, Node lido do `.nvmrc`, `pnpm install --frozen-lockfile`, `pnpm check`) em toda PR e em todo push na `main`. Job `deploy` depois do `check`, só em push na `main` e só com `if: vars.DEPLOY_ENABLED == 'true'`: roda `pnpm exec cf deploy` (que faz o build), com `CF_SEND_TELEMETRY=false` e o segredo `CLOUDFLARE_API_TOKEN` só no `env` desse passo, sem `--force`, `--prebuilt` nem `--dry-run`.
- **Fora:** Durable Object e `@cloudflare/vitest-plugin` (E-09); Zustand, roteador e Playwright (E-11); componentes 8bitcn (E-07); paleta, fonte final e Fontsource (E-13); Motion (E-42); projeto de teste do `engine` com cobertura de 90% (E-08); fast-check (E-12); glossário e `docs/agents/` (E-04).
- **Pronto quando:**
  - `pnpm check` passa localmente e no CI;
  - `pnpm dev` mostra a página com a versão do protocolo vinda de `/api/saude`;
  - o teste do Worker passa;
  - com o `DEPLOY_ENABLED` ligado, o merge publica a página no `workers.dev`; se a E-03 ainda não terminou, é ela que confere este item.
- **Status:** concluída ([PR #1](https://github.com/enzomurayama/pixel-pot/pull/1))

### E-03 · Cloudflare e GitHub

- **Tipo:** Sem PR
- **Responsável:** dono
- **Depende de:** E-01 (as fases B e C acontecem com a PR da E-02 aberta)
- **Regras:** —
- **Escopo:** três fases; cada item traz a tela ou o comando e uma forma de conferir.
  - **Fase A, a qualquer momento, em paralelo à E-02:**
    - conta pessoal da Cloudflare no plano Free;
    - subdomínio `enzomurayama.workers.dev` registrado no painel (sem ele, o deploy do CI falha);
    - token pelo modelo "Edit Cloudflare Workers", limitado à conta, sem filtro de IP e sem expiração, salvo só como o segredo de repositório `CLOUDFLARE_API_TOKEN` (sem `CLOUDFLARE_ACCOUNT_ID` e sem GitHub Environment). O token nunca vai para um `.env`;
    - auto-merge desligado e "Automatically delete head branches" desligado, porque as branches nunca são apagadas; os modos de merge (squash, merge commit e rebase) ficam a critério do dono.
  - **Fase B, com a branch da E-02 pronta, antes do merge:**
    1. abrir a PR da E-02 e esperar o primeiro `check`;
    2. criar o ruleset da `main`: alvo na branch padrão, bloqueia force push e exclusão, exige PR com 0 aprovações e o status `check`, sem exigir branch atualizada, com bypass "Always" para o papel Repository admin (cobre os commits de documentação e o push do `start E-xx`);
    3. `cf auth login` (OAuth) e `pnpm exec cf deploy` na branch;
    4. abrir `https://pixel-pot.enzomurayama.workers.dev/api/saude`;
    5. ligar a variável: `gh variable set DEPLOY_ENABLED --body true`.
  - **Fase C:** mesclar a PR da E-02. O job `deploy` publica.
  - **Plano B** (plugin de Vite 1.x com `wrangler.jsonc` e `wrangler deploy`): só quando o `cf deploy` falha na fase B ou C por defeito do CLI, e não da configuração; conta como defeito do CLI quando o erro se repete na versão mais recente do `cf` e há uma issue aberta em `cloudflare/cf`, ou quando não há saída em uma sessão. Antes do merge, a troca se faz na própria branch da E-02; depois, numa PR `fix/deploy-plugin-v1`. A troca é registrada em T-09 e na seção 10 da especificação, e o `DEPLOY_ENABLED` fica desligado enquanto isso.
- **Fora:** o conteúdo do `ci.yml` (E-02).
- **Pronto quando:**
  - `gh api repos/enzomurayama/pixel-pot` mostra o auto-merge e o apagar automático de branches desligados;
  - `gh api repos/enzomurayama/pixel-pot/rulesets` mostra o ruleset da `main` como descrito;
  - `gh secret list` mostra o `CLOUDFLARE_API_TOKEN`;
  - `gh variable list` mostra `DEPLOY_ENABLED` igual a `true`;
  - depois do merge da E-02, o job `deploy` passou e `https://pixel-pot.enzomurayama.workers.dev` mostra a página.
- **Status:** concluída (conferida em 23/12/2026: as fases B e C rodaram depois do merge da E-02, na `main`; o primeiro deploy automático passou no [run 51486439538](https://github.com/enzomurayama/pixel-pot/actions/runs/51486439538))

### E-04 · Glossário e documentos dos agentes

- **Tipo:** PR
- **Branch:** `docs/glossary-and-agent-docs` (PR `docs: glossary and agent docs (E-04)`)
- **Depende de:** E-02 (sem o `ci.yml` na `main`, o `check` obrigatório não roda, e o `CLAUDE.md` cita comandos que só existem depois do esqueleto)
- **Regras:** —
- **Escopo:**
  - **`GLOSSARY.md`** na raiz, no formato da skill `domain-modeling` traduzido: `# Pixel Pot`, uma frase sobre o contexto e `## Linguagem`, com cada termo como `**Termo**:`, uma ou duas frases e, quando houver, a linha `_Evite_: ...`. Os termos ficam agrupados em subtítulos (Sala e pessoas, Partida e rodada, Apostas, Aprimoramentos), e os IDs de regra continuam nas definições. A seção 3 da especificação vira só um link, e as citações do glossário na seção 0 (item 5), na APR-13 e em P-15 passam a apontar para o `GLOSSARY.md`. A etapa só move e converte; o vocabulário já foi decidido.
  - **`CLAUDE.md`** na raiz (sem `AGENTS.md`), em português, com umas 50 linhas, só regras e links: o projeto em duas frases, com links para a especificação, este roteiro e o `GLOSSARY.md`; a precedência (regras da seção 6, depois o resto da especificação, depois o roteiro e por último o código; código que contraria uma regra é bug; mudar uma regra [Decidido] exige o aval do dono; o que não está coberto vira pergunta); os comandos (Node 26 pelo `.nvmrc`, `pnpm install`, `pnpm dev`, `pnpm check`); os idiomas (documentos e nomes de teste em português; no código, os termos do glossário; branches, commits e PRs em inglês); o bloco `## Agent skills` da `setup-matt-pocock-skills` (Issue tracker, Domain docs) com mais um item, "Etapas do roteiro", que aponta para `docs/agents/etapas.md`. Nada sobre o formato dos commits, que fica com a skill `commit` do dono.
  - **`docs/agents/`:** `issue-tracker.md` (Markdown local em `.scratch/`, tirado do modelo da skill, com "Wayfinding operations"; os bugs das partidas de teste viram etapas do roteiro, não issues do GitHub); `domain.md` (tirado do modelo da skill); `etapas.md` (o fluxo da seção 2.5 deste roteiro, sempre com links, sem copiar o texto: do commit `start E-xx` e da branch a partir de `origin/main` até `pnpm check`, `/code-review`, o Status na própria PR e a mensagem de entrega com o título da PR com o ID da etapa; os testes ficam num link para a seção 3 deste roteiro).
  - **Especificação:** o Estado do cabeçalho passa a ser "Em implementação: ver `docs/roteiro-mvp.md`", e a seção 0 deixa de dizer "enquanto não houver código", mantendo a especificação como fonte da verdade das regras, com a mesma precedência do `CLAUDE.md`.
  - **`README.md`:** um link para o `GLOSSARY.md`.
- **Fora:** `docs/adr/` (criado com o primeiro ADR); `triage-labels.md`; mudanças de vocabulário (já feitas na especificação); a estratégia de testes (seção 3 deste roteiro); o formato dos commits (skill `commit` do dono).
- **Pronto quando:**
  - o `GLOSSARY.md` está na raiz, no formato descrito, com todos os termos da seção 3; a seção 3 é só um link, e a seção 0, a APR-13 e P-15 apontam para ele;
  - o `CLAUDE.md` e os três arquivos de `docs/agents/` existem com o conteúdo descrito;
  - o Estado e a seção 0 da especificação estão atualizados;
  - conferência à mão: uma sessão nova do Claude Code, perguntada "como começo a próxima etapa do roteiro?", descreve o fluxo de `etapas.md` sem abrir os tickets do mapa.
- **Status:** concluída ([PR #2](https://github.com/enzomurayama/pixel-pot/pull/2))

### E-05 · Proposta de design

- **Tipo:** Sem PR
- **Responsável:** agente, com o aval do dono
- **Depende de:** —
- **Regras:** VIS-01, VIS-02, VIS-03, VIS-04
- **Escopo:** o agente busca referências profissionais de pixel art (jogos e interfaces de jogo, paletas do Lospec) e monta uma proposta de design em `docs/guia-visual.md`, para que toda a arte e todas as telas sigam um só padrão e estilo:
  - as referências, com links e o que se tira de cada uma;
  - de duas a três paletas candidatas do Lospec;
  - as fontes candidatas da VIS-02 (Pixelify Sans, Press Start 2P, VT323), conferidas nos acentos do português;
  - a grade de 16×16 px e a escala só por números inteiros (VIS-02, VIS-04);
  - o layout da mesa: circular até 6 assentos, oval ou lista compacta acima disso (VIS-02);
  - as regras de estilo de toda a arte: contorno, sombreamento, dithering, direção da luz, densidade de pixels e o uso da paleta em ícones, sprites, efeitos e telas.

  O dono aprova, pede ajustes e aponta o que não gostou; o agente revisa até o aval. O guia vai para a `main` num commit de documentação, que também acrescenta à VIS-05 um link para ele e marca o Status. Não há Figma.
- **Fora:** a escolha final da paleta e da fonte, testadas no celular (E-06); a arte final (E-41 a E-43); os sons (E-40).
- **Pronto quando:**
  - o `docs/guia-visual.md` está na `main`, com as partes acima;
  - o dono aprovou a proposta;
  - a VIS-05 tem o link para o guia.
- **Status:** concluída (aprovada pelo dono em 23/12/2026 como ponto de partida; o guia continua aberto a ajustes, VIS-06)

### E-06 · Protótipo visual

- **Tipo:** Protótipo
- **Branch:** `prototype/visual`
- **Depende de:** E-02, E-05
- **Regras:** VIS-02, VIS-04, VIS-05
- **Escopo:** uma página com dados falsos, criada a partir da `main` depois do esqueleto e usando o `tema.css` de verdade: a mesa com 3, 6 e 10 assentos (circular, oval ou lista compacta), saldos, pote, a vez de quem joga, um modal de confirmação e o lobby, no celular, no tablet e no notebook, nas paletas e nas fontes candidatas do guia, trocáveis só pelo `tema.css`. Começa pela fonte (VIS-04). O dono testa no celular com os amigos, confere num tablet e num notebook e escolhe a paleta e a fonte. A escolha vai para a seção 11 da especificação e para o guia, com os layouts por tamanho de tela, num commit de documentação na `main` que também marca o Status, e pode ser revista depois (VIS-06). A branch nunca é mesclada. Ao longo da etapa, o dono recusou as candidatas e escolheu a AAP-64 e a Jersey 10, trocou a mesa circular pela versão Feltro e criou a regra das cores de ficha (VIS-02, VIS-07); o registro está no guia visual, seção 8.
- **Fora:** aplicar a paleta e a fonte no código de verdade (E-13); os sons (E-40); sprites, ícones e animações finais (E-41 a E-43).
- **Pronto quando:**
  - a paleta (nome e link do Lospec) e a fonte estão na seção 11 da especificação e no `docs/guia-visual.md`;
  - a fonte escolhida mostra ã, ç, é e ô;
  - o dono testou a página no celular com os amigos;
  - a página funciona no celular, num tablet e num notebook, e os pontos de quebra estão no guia;
  - a branch `prototype/visual` está no GitHub, sem PR.
- **Status:** concluída (o dono testou a página no celular com os amigos em 24/12/2026; a branch `prototype/visual` segue no GitHub, sem PR)

### E-07 · Componentes 8bitcn

- **Tipo:** PR
- **Branch:** `feat/ui-components`
- **Depende de:** E-02
- **Regras:** VIS-04
- **Escopo:** instala de uma vez os componentes 8bitcn nas variantes `radix/` que o MVP usa, antes que o registro os remova: `button`, `input`, `label`, `dialog`, `alert-dialog`, `card`, `badge`, `switch`, `select`, `radio-group`, `checkbox`, `progress`, `toast`/`sonner`, `tooltip`, `sheet` ou `drawer`, `separator` e `tabs` (a lista pode ser ajustada na PR). O que faltar vem do shadcn/ui (Radix). Os tokens do shadcn (`--primary`, `--background`…) viram apelidos, no `tema.css`, para os nomes do jogo. Não há página de vitrine.
- **Fora:** as telas (E-11 em diante); a paleta e a fonte finais (E-13).
- **Pronto quando:**
  - todos os componentes da lista estão no repositório;
  - nenhuma cor literal nos componentes (`grep`).
- **Status:** concluída ([PR #3](https://github.com/enzomurayama/pixel-pot/pull/3)); as telas usam peças próprias, e os componentes, sem uso, saíram do repositório em 26/12/2026

### E-08 · Núcleo e lobby do `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-core-lobby`
- **Depende de:** E-04
- **Regras:** SALA-01, SALA-02, SALA-03, CONF-04 (versão), ARQ-02, ARQ-07, ARQ-12 (esquema)
- **Escopo:** a primeira PR do `engine` com regras.
  - A interface do núcleo, fixada aqui e estendida pelas etapas seguintes: `estadoInicial(idSala)`; `aplicar(estado, comando, contexto)`, que devolve `{ ok: true, estado }` ou `{ ok: false, erro }`; `visaoDoJogador(estado, idJogador)`; `proximoPrazo(estado)`; `esquemaEstado` (Zod) e `VERSAO_ESQUEMA`. O evento do ARQ-04 é o próprio comando aplicado: `aplicar` não devolve eventos separados.
  - O `contexto { agora, conectados, semente? }` vem do servidor em todo comando; o `engine` nunca descobre a hora, a sorte nem a presença sozinho (ARQ-02).
  - Os erros são códigos estáveis, reunidos na união exportada `CodigoErro` (`"APELIDO_EM_USO"`, `"VERSAO_ANTIGA"`…), sem texto em português.
  - Os comandos `ENTRAR` (o primeiro vira o líder, SALA-01; apelido de 1 a 16 caracteres, sem espaços nas pontas e único sem diferenciar maiúsculas, SALA-02; até 10 jogadores, SALA-03) e `TROCAR_APELIDO`, e a checagem da `versao` do estado (CONF-04).
  - A visão do lobby. Não há comando "criar sala": o servidor chama `estadoInicial` (E-09).
  - O `engine` vira projeto de teste no `vitest.config.ts`, com o mínimo de 90% de cobertura.
- **Fora:** `CONFIGURAR_SALA`, `COMECAR_JOGO` e o fast-check (E-12); o protocolo e o servidor (E-09); o token e o `RECONECTAR` (E-10); as telas (E-11).
- **Pronto quando:** os itens comuns das PRs do `engine` (seção 2.6), sem o fast-check.
- **Status:** concluída ([PR #4](https://github.com/enzomurayama/pixel-pot/pull/4))

### E-09 · Sala no servidor

- **Tipo:** PR
- **Branch:** `feat/server-room`
- **Depende de:** E-08
- **Regras:** ARQ-01, ARQ-03, ARQ-04 (log), ARQ-06, ARQ-08 (persistência), ARQ-11, ARQ-12, CONF-04 (`idComando`), SALA-12
- **Escopo:**
  - `POST /api/salas`: o Worker gera o ID longo e aleatório (SALA-12) e inicializa o Durable Object com `estadoInicial` e a configuração padrão.
  - O Durable Object com PartyServer (0.5.10 ou mais recente) e hibernação de WebSocket, declarado com `storage: "sqlite"` no `cloudflare.config.ts` e endereçado pelo nome (`idFromName`/`getServerByName`), sem sobrescrever `alarm`, `webSocketMessage`, `webSocketClose` nem `webSocketError` (ARQ-08).
  - As tabelas `estado`, `eventos` e `sessoes`, gravadas na mesma transação a cada comando (ARQ-11).
  - O **cano genérico**: o servidor não conhece nenhum comando. Ele recebe a mensagem, valida com Zod, chama `aplicar(estado, comando, contexto)` com `agora` e uma `semente` nova a cada comando (gravada no evento), grava e manda a cada conexão a visão inteira dela (`visaoDoJogador`), sem diffs. O erro de um comando recusado vai só para quem o enviou.
  - O protocolo em `packages/engine/src/protocolo/`, separado das regras: os esquemas Zod das mensagens do cliente (comando com `idComando` e `versao`) e do servidor (visão, erro, sala expirada). Uma mudança incompatível sobe a `VERSAO_PROTOCOLO`, não a `VERSAO_ESQUEMA`.
  - O descarte de `idComando` repetido, procurado na tabela `eventos` (CONF-04).
  - A validação da `versaoEsquema` ao carregar: uma versão desconhecida leva a "esta sala expirou, crie outra" (ARQ-12). Até o MVP, não há migrações: uma mudança no formato só sobe a versão.
  - Conectar a um Durable Object sem `estado` (nunca criado ou já limpo) é recusado com `SALA_INEXISTENTE`, para um link antigo não recriar uma sala vazia.
  - O `@cloudflare/vitest-plugin` entra aqui.
- **Fora:** handshake, token e visitante (E-10); alarme e limpeza de 1 h (E-19); presença por ping (E-26); reatribuição de assento (E-27); telas (E-11).
- **Pronto quando:**
  - testes do Durable Object: `POST /api/salas` cria a sala; `estado`, `eventos` e `sessoes` gravados na mesma transação; o estado relido do SQLite depois de recriar a instância; `idComando` repetido descartado; `versaoEsquema` desconhecida leva a "sala expirou"; `SALA_INEXISTENTE` para uma sala que não existe;
  - o relatório de cobertura do servidor é gerado.
- **Status:** concluída ([PR #5](https://github.com/enzomurayama/pixel-pot/pull/5))

### E-10 · Sessão e handshake

- **Tipo:** PR
- **Branch:** `feat/server-session`
- **Depende de:** E-09
- **Regras:** ARQ-10, SALA-08
- **Escopo:**
  - **Handshake:** a versão do protocolo vai na query do WebSocket (`?v=1`), e o servidor recusa no `onConnect`, com um código de fechamento próprio, a versão incompatível, o que faz o cliente recarregar (ARQ-10).
  - **Token:** a resposta do `ENTRAR` traz o token, gravado em `sessoes` (token → id do jogador). O token nunca vai para `eventos` nem para a URL, que pode aparecer no Workers Logs: vai na primeira mensagem, o `RECONECTAR(token)` (SALA-08).
  - **Visitante:** sem token, no lobby, a pessoa vê a lista de apelidos e o campo para entrar; durante a partida, vê só "partida em andamento; o link volta a aceitar jogadores no lobby", sem a mesa.
  - `conectados` do `contexto` são os WebSockets abertos (`getWebSockets`), até a presença por ping (E-26).
  - O protocolo ganha as mensagens de versão incompatível e de `RECONECTAR`.
- **Fora:** as telas (E-11); a reatribuição de assento (E-27); a presença por ping (E-26).
- **Pronto quando:**
  - testes do Durable Object: o handshake recusa uma versão incompatível com o código próprio; o `RECONECTAR` com o token volta ao mesmo assento; o token não aparece em `eventos`; o visitante recebe só a visão de visitante.
- **Status:** concluída ([PR #6](https://github.com/enzomurayama/pixel-pot/pull/6))

### E-11 · Lobby no cliente

- **Tipo:** PR
- **Branch:** `feat/client-lobby`
- **Depende de:** E-10, E-07
- **Regras:** SALA-01, SALA-02, SALA-08, ARQ-10, ARQ-12
- **Escopo:**
  - O store Zustand, guardando a visão que chega do servidor, e o roteador mínimo (`/` e `/s/:id`).
  - A conexão por PartySocket, com o token guardado no aparelho e mandado no `RECONECTAR`.
  - A tela inicial (criar sala), entrar com o apelido, o lobby em tempo real e trocar o apelido.
  - As telas de sala expirada (ARQ-12 e `SALA_INEXISTENTE`), de recarga por versão incompatível (ARQ-10) e de partida em andamento (visitante).
  - O `Record<CodigoErro, string>` com as mensagens em português de todos os códigos existentes; um código sem tradução quebra o `tsc`. O erro aparece num toast, só para quem enviou o comando.
  - O Playwright entra aqui (pasta `e2e/`), no job `check`, só com Chromium, viewport de celular e vários contextos, com o teste do Marco 1.
- **Fora:** configuração da sala e mesa, paleta e fonte finais (E-13 e E-49).
- **Pronto quando:**
  - o teste do Marco 1 passa no CI: dois contextos, criar a sala, entrar com o apelido, ver o lobby;
  - no deploy: criar a sala num celular, abrir o link em outro, entrar com o apelido e ver os dois no lobby em tempo real; recarregar mantém o assento.
- **Status:** concluída ([PR #7](https://github.com/enzomurayama/pixel-pot/pull/7))

---

## Marco 2: Mesa jogável

Ao fim dele: uma partida completa sem aprimoramentos, o caminho da PERS-08, com eliminação e vencedor manuais e o prazo do turno. As telas usam a paleta e a fonte finais, com transições simples, e se adaptam ao celular, ao tablet e ao notebook.

### E-48 · Apelido de 12 caracteres e cor de ficha

- **Tipo:** PR
- **Branch:** `feat/nickname-and-chip-color`
- **Depende de:** E-11, E-06
- **Regras:** SALA-02, VIS-04, VIS-07
- **Escopo:** as duas regras que o protótipo visual mudou ou criou e que já valem para o lobby. Vem antes da E-12 porque mexe no `Estado` e no esquema Zod, como as outras etapas da fila do `engine`.
  - O apelido passa a ter de 1 a 12 caracteres (SALA-02): o limite do `engine`, a mensagem de erro e o campo do lobby no cliente, e os testes que usavam 16.
  - A cor de ficha (VIS-07): no `ENTRAR`, o `engine` sorteia, pela semente do `contexto`, uma das 10 cores ainda livres na sala; a cor fica no assento, no esquema e na visão do lobby, e o lobby mostra cada jogador com a sua cor. Os nomes das cores são os do guia visual (seção 8).
  - As rampas das 10 cores de ficha (`--color-ficha-<cor>-*`) entram no `tema.css`, copiadas do protótipo, porque o lobby já as usa.
- **Fora:** a mesa na tela (E-49); os outros tokens do tema final (E-47); os sprites recoloridos por jogador (E-47).
- **Pronto quando:**
  - os itens comuns das PRs do `engine` (seção 2.6);
  - um apelido de 12 caracteres entra, e um de 13 é recusado, no `engine` e no campo do lobby;
  - dois jogadores da mesma sala nunca têm a mesma cor, e o mesmo `contexto` dá a mesma cor (determinismo).
- **Status:** concluída ([PR #9](https://github.com/enzomurayama/pixel-pot/pull/9))

### E-46 · Telas do Marco 1 no tablet e no notebook

- **Tipo:** PR
- **Branch:** `feat/ui-responsive-screens`
- **Depende de:** E-11, E-06
- **Regras:** VIS-02
- **Escopo:**
  - A moldura das telas deixa de ser uma coluna fixa de celular: a tela inicial, o lobby e os avisos (sala expirada, versão incompatível, partida em andamento) se adaptam ao celular, ao tablet e ao notebook, com os pontos de quebra do `docs/guia-visual.md`.
  - O Playwright ganha os viewports de tablet e de notebook, e o teste do Marco 1, que hoje fixa o Pixel 7 no próprio arquivo, roda nos três.
- **Fora:** o formulário da configuração (E-13) e a mesa (E-49), que já nascem responsivos pelos itens comuns da seção 2.6; o tema final (E-13).
- **Pronto quando:**
  - o teste do Marco 1 passa no CI nos três viewports;
  - no deploy: a tela inicial e o lobby aproveitam a largura do tablet e do notebook, sem a coluna estreita de celular, e continuam bons no celular.
- **Status:** concluída ([PR #10](https://github.com/enzomurayama/pixel-pot/pull/10); conferida pelo dono em 25/12/2026)

### E-12 · Começo do jogo no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-game-start`
- **Depende de:** E-08, E-48
- **Regras:** SALA-02 (apelido travado na partida), SALA-04, SALA-05, SALA-06, SALA-07, SALA-11, SALA-15 (sem o custo da votação), ORD-01, APO-11, APR-07, PERS-08, ARQ-04 (partida no log), ARQ-07
- **Escopo:**
  - `CONFIGURAR_SALA`, com o esquema Zod da configuração (faixas e padrões da SALA-15), compartilhado com o formulário.
  - `COMECAR_JOGO` com pelo menos 2 jogadores conectados, pelo `contexto` (SALA-11); a sala travada durante a partida (SALA-07); o sorteio da ordem com a semente do `contexto` (ORD-01); o ante (APO-11). Sem aprimoramentos, o sorteio vai direto às apostas (PERS-08).
  - O mínimo de 2 conta só quem está conectado e tem assento: o `conectados` do servidor inclui os visitantes. `TROCAR_APELIDO` é recusado fora do lobby (SALA-02).
  - O começo de uma rodada (ante, ativos, apostas zeradas) é uma função só, que a E-14, a E-16 e a E-18 estendem.
  - **Para as telas:** a visão traz a configuração, a fase, a ordem, os saldos, o pote e o número da rodada; a pré-visualização dá o saldo de cada um depois de começar o jogo. Durante a partida, a visão de quem não tem assento não traz a mesa (SALA-07, ARQ-07).
  - O número da partida entra no `Estado`, e o servidor o grava na coluna `partida` do log, que hoje é sempre 0 (ARQ-04, SALA-14).
  - O fast-check entra aqui: o gerador de sequências de comandos válidos e as três propriedades da seção 3 (dinheiro total constante, saldo ≥ 0 e determinismo).
- **Fora:** apostas (E-14); custo da votação (E-23); catálogo e fase de compras (E-28, E-30); formulário (E-13).
- **Pronto quando:** os itens comuns das PRs do `engine`, com as três propriedades passando, e um teste do Durable Object com o número da partida no log e o visitante sem a mesa.
- **Status:** concluída ([PR #11](https://github.com/enzomurayama/pixel-pot/pull/11))

### E-14 · Apostas no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-betting`
- **Depende de:** E-12
- **Regras:** APO-01, APO-02, APO-03, APO-04, APO-05, APO-06, APO-07, APO-10, APO-12, ORD-03, CONF-03 (pré-visualização), ARQ-07
- **Escopo:** `PASSAR`, `COBRIR`, `AUMENTAR(novoTotal)`, `MAXIMO` e `SAIR`; os turnos na ordem da mesa, começando pelo primeiro da ordem (ORD-03); o teto fixo da menor pilha (APO-07); o aumento mínimo (APO-12); o fechamento da fase (APO-06, APO-10).
  - O `novoTotal` é quanto o jogador terá apostado na fase de apostas depois da ação, sem o ante (APO-12), nunca o acréscimo.
  - Se só resta um ativo, a fase vai para `LIQUIDACAO` e para ali; a E-16 a torna automática (APO-09).
  - Sair da rodada é uma função só, que a E-18 (tempo esgotado) e a E-20 (eliminar e remover) reusam.
  - **Para as telas:** a visão traz a vez, o teto, a maior aposta, a aposta de cada um e quem saiu; a pré-visualização dá, a partir da visão, as ações permitidas, os limites do aumento, se o máximo é all-in e o valor pago e o saldo depois de cada ação.
- **Fora:** rodada real, vencedor e liquidação (E-16); prazo do turno (E-18); votação (E-23); `BLOQUEAR_AUMENTO` (E-32).
- **Pronto quando:** os itens comuns das PRs do `engine`.
- **Status:** concluída ([PR #12](https://github.com/enzomurayama/pixel-pot/pull/12))

### E-16 · Liquidação no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-settlement`
- **Depende de:** E-14
- **Regras:** APO-09, VEN-01, VEN-02, VEN-03, VEN-04, VEN-06, VEN-07, ORD-02, ORD-04, ELI-01, ELI-02, ELI-05, ELI-08, LID-01, APR-13 (passos 2, 4 e 5), SALA-14, CONF-03 (pré-visualização), ARQ-07
- **Escopo:** a vitória automática (APO-09); `INICIAR_RODADA_REAL`, `DECLARAR_VENCEDORES` (com empate, VEN-04) e `ANULAR_RODADA` (VEN-06); a liquidação sem efeitos; a função única de arredondamento (VEN-07); a eliminação por saldo abaixo do mínimo (ELI-01, ELI-02); o `FIM`, inclusive quando ninguém sobra (ELI-08); o avanço da ordem (ORD-02, ORD-04); `NOVA_PARTIDA` (SALA-14).
  - Quem é eliminado por saldo já vira espectador, sem comandos (ELI-05), ou líder eliminado, com os controles (LID-01): os comandos do líder checam a liderança, não se ele está ativo.
  - O saldo de quem é eliminado por saldo fica parado com ele (ELI-01).
  - **Para as telas:** a `LIQUIDACAO` termina no mesmo comando que a começa, e o cliente nunca a vê. Por isso, o `Estado` e a visão guardam o resultado da última rodada (vitória, empate, vitória automática ou anulação, quanto cada um recebeu e quem foi eliminado), os eliminados e os vencedores da partida. A pré-visualização dá o saldo de cada um depois de declarar os vencedores ou de anular a rodada.
- **Fora:** seguros e bônus na liquidação (E-33); eliminação, remoção e vencedor manuais (E-20); histórico (E-35).
- **Pronto quando:** os itens comuns das PRs do `engine`.
- **Status:** concluída ([PR #13](https://github.com/enzomurayama/pixel-pot/pull/13))

### E-18 · Prazo do turno no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-turn-deadline`
- **Depende de:** E-16
- **Regras:** INA-01 (apostas), INA-03, ARQ-08 (parte do `engine`), CONF-04 (versão)
- **Escopo:** os prazos guardados no estado, `proximoPrazo` devolvendo o mais próximo e o comando do sistema `TEMPO_ESGOTADO` nas apostas, que tira o jogador da vez da rodada (INA-01). Um comando feito sobre o estado anterior ao prazo é recusado pela `versao` (INA-03, CONF-04).
  - Uma ação de aposta com `agora` igual ou maior que o prazo é recusada, mesmo que o alarme ainda não tenha disparado (INA-01), e o `TEMPO_ESGOTADO` só vale a partir do prazo.
  - O `TEMPO_ESGOTADO` não tem jogador: o tipo `Comando` e a persistência do servidor, que hoje supõem um `idJogador` em todo comando, passam a aceitar isso.
  - **Para as telas:** a visão traz o prazo do turno.
- **Fora:** alarme, limpeza de 1 h e contador na tela (E-19); prazo da fase de compras (E-30); prazo da votação (E-23); turno de 10 s para quem caiu (E-25).
- **Pronto quando:** os itens comuns das PRs do `engine`.
- **Status:** concluída ([PR #14](https://github.com/enzomurayama/pixel-pot/pull/14))

### E-20 · Controles do líder no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-leader-controls`
- **Depende de:** E-18
- **Regras:** APO-09, ELI-01, ELI-03, ELI-05, ELI-06, ELI-07, INA-04, LID-01, LID-03, CONF-03 (pré-visualização), ARQ-07
- **Escopo:** `ELIMINAR_JOGADOR` (ELI-06), `DECLARAR_VENCEDOR_PARTIDA` (ELI-07, anulando a rodada em andamento), `REMOVER_JOGADOR` (INA-04), `PASSAR_LIDERANCA` só para um jogador conectado (LID-03), espectadores (ELI-05) e líder eliminado (LID-01), como na E-16.
  - Eliminar ou remover conta como sair da rodada: se for a vez do jogador, ela passa adiante, com prazo novo; se sobrar um só ativo, em qualquer fase da rodada, ele vence na hora (APO-09); se sobrar um só não eliminado, ele vence a partida (ELI-01, ELI-06).
  - O saldo de quem é eliminado ou removido pelo líder sai do jogo e entra na conta da propriedade do dinheiro (seção 3).
  - `PASSAR_LIDERANCA` para quem está desconectado, ou não tem assento, é recusado com um código de erro próprio (LID-03).
  - Remover e passar a liderança valem também no lobby.
  - **Para as telas:** a pré-visualização dá o saldo de cada um depois de eliminar, remover ou declarar o vencedor da partida.
- **Fora:** assumir a liderança (E-25); telas (E-21).
- **Pronto quando:** os itens comuns das PRs do `engine`.
- **Status:** concluída ([PR #15](https://github.com/enzomurayama/pixel-pot/pull/15))

### E-47 · Pipeline de sprites e densidade de pixel

- **Tipo:** PR
- **Branch:** `feat/sprite-pipeline`
- **Depende de:** E-06
- **Regras:** VIS-01, VIS-02, VIS-04, VIS-07
- **Escopo:** a base de toda a arte do jogo, pelo [ADR-0001](adr/0001-sprites-em-png-com-cores-chave.md): os sprites em PNG desenhados num editor, as cores de cada jogador trocadas no build, e um só tamanho de pixel da arte por tela, sempre inteiro em pixels do aparelho (sem mixels), do celular de 360 px ao notebook, em pé e deitado. A arte aprovada na E-06 é a primeira a passar por ela. Antes de tudo, os tokens do tema final entram no `tema.css`, vindos do protótipo, porque o gerador e a camada do texto os leem: a AAP-64 e as duas exceções (guia visual, seção 2) e os tamanhos de texto da Jersey 10, com a fonte servida pelo Fontsource. As rampas das 10 cores de ficha já estão lá, desde a E-48. Eles ficam ao lado dos provisórios, sem mudar as telas; a E-13 passa as telas para eles.
  1. **Contrato do PNG.** O gerador valida cada arquivo e quebra o build, dizendo o arquivo e o pixel, se algo falhar:
     - Um PNG por sprite em `apps/pixel-pot/src/client/arte/`, com nome em kebab-case em português (`bolsa-saldo.png`, `ficha-lado.png`). Uma animação é uma tira horizontal de quadros do mesmo tamanho. Os arquivos do editor (`.aseprite`, `.piskel`), quando houver, ficam em `arte/fontes/` e não entram no build. O editor é livre (Aseprite recomendado; Piskel e LibreSprite servem): o contrato é o PNG.
     - A tela do sprite é um bloco da grade, de 16×16 ou de 32×32 (2×2 blocos, guia visual, seção 4). O desenho fica dentro do bloco, e a margem transparente faz parte do sprite, para todos alinharem igual (os ícones de 10×10 e de 8×8 ficam centrados num bloco de 16×16, como no protótipo). As únicas exceções, declaradas no manifesto, são as fatias de moldura e as tiras de animação.
     - Só as cores do `tema.css` (a AAP-64 e as exceções aceitas pelo dono, guia visual, seção 2), mais as cores-chave. Transparência só de 0 ou de 100%, porque a semitransparência borra a borda na ampliação. No máximo 8 cores por sprite, sem contar o contorno (guia visual, seção 6); desde a E-41, 16.
     - Os pixels são lidos crus, ignorando o perfil de cor (os chunks `iCCP`, `gAMA` e `sRGB`), e a saída sai sem esses chunks, para nenhum navegador "corrigir" as cores.
  2. **Cores-chave e variações:**
     - Os sprites que mudam por jogador (a ficha de cima e a de lado, os medalhões de 16×16 e de 20×20 e o ícone da aposta) usam uma rampa-chave de 4 cores (profundo, sombra, base e claro) e uma cor-chave para as listras, todas fora da AAP-64 (magentas puros), que nunca aparecem na tela.
     - O gerador troca as chaves pela rampa `--color-ficha-<cor>-*` de cada uma das 10 cores e pela rampa cinza do eliminado (sem listras), lendo os valores do `tema.css`: a paleta continua num arquivo só (VIS-04). As listras seguem o protótipo: marfim, e vermelhas na ficha branca.
     - O aro de ouro da vez é um sprite à parte, por cima do medalhão, para não dobrar as variações.
     - Uma cor-chave num sprite não marcado como recolorível no manifesto, ou um recolorível sem cor-chave, quebra o build.
  3. **Gerador no build:** um plugin local do Vite, que roda no `dev` e no `build`, valida os PNGs, troca as cores e junta tudo em atlas PNG, com 2 pixels transparentes entre os sprites, para um vizinho nunca vazar na borda ao ampliar. Ele publica um manifesto tipado (`virtual:sprites`), com o nome, a posição no atlas, o tamanho, os quadros e as cores de cada sprite; um nome de sprite que não existe vira erro de tipo. A lógica (validar, trocar e empacotar) fica em funções puras, testadas com Vitest. As saídas do gerador não vão para o git.
  4. **Tamanho do pixel da arte (`--u`):**
     - O `--u` vale `k / devicePixelRatio` px CSS, com `k = round(alvo × devicePixelRatio)` e `k` inteiro, sendo o alvo o tamanho em px CSS do ponto de quebra (hoje 2 no celular, 3 no tablet e 4 no notebook, pela largura e pela altura, como no guia visual). Exemplos: densidade 2,625 (Android comum), k = 5 e u = 1,905 px; densidade 3, k = 6 e u = 2 px; Windows a 125%, k = 5 e u = 4 px.
     - Um módulo do cliente calcula o `--u` no `:root` antes da primeira pintura (no início do `main.tsx`) e o recalcula quando muda o ponto de quebra ou a densidade: zoom do navegador ou janela arrastada para outro monitor (`matchMedia("(resolution: …dppx)")`). Sem JavaScript, vale o `--u` fixo do CSS.
     - O zoom de pinça do celular não muda a densidade e fica de fora: quem amplia aceita o borrado, e a acessibilidade vem antes.
  5. **Encaixe na grade do aparelho:** com o `--u` inteiro, falta a origem. Um sprite centrado numa caixa de largura ímpar começa em meio pixel do aparelho e sai com uma coluna mais larga. O `<Sprite>` e a `<Moldura>` encaixam a origem: depois do layout, leem o `getBoundingClientRect()`, calculam a sobra fracionária em pixels do aparelho e aplicam um `translate` que a desfaz. A leitura é feita em lote, num só `requestAnimationFrame`, quando o layout muda (`ResizeObserver` na raiz da tela).
  6. **Componentes:**
     - `<Sprite nome cor? quadro?>`: o atlas no `background-image`, com `background-size` e `background-position` em múltiplos de `--u`, `image-rendering: pixelated` e tamanho fixo em `--u`, sem salto de layout enquanto o atlas carrega. Leva `role="img"` e um rótulo quando tem significado; senão, `aria-hidden`.
     - `<Moldura>` em 9 fatias desenhadas no editor (`border-image`, com a largura da borda em `--u`), no lugar das sombras internas e dos cantos em código do protótipo. O miolo usa uma cor do tema ou uma textura em ladrilho.
     - `<Pilha cor quantas>`: empilha a ficha de lado e a de cima em passos de `--u`. O pote é uma pilha por jogador, como no protótipo.
     - `<Medalhao>`: o sprite da cor do jogador, com a inicial em sprite (item 7).
  7. **Letras da arte:** um alfabeto em sprite, na grade da arte, para a inicial do medalhão: A a Z, 0 a 9 e as maiúsculas acentuadas do português (Á, Â, Ã, À, É, Ê, Í, Ó, Ô, Õ, Ú, Ç). A inicial é o primeiro grafema do apelido (`Intl.Segmenter`), em maiúscula. Sem sprite para ele, o acento é tirado (`normalize("NFD")`); se ainda faltar (emoji, símbolo, outro alfabeto), entra um glifo genérico desenhado, uma estrela.
  8. **Camada do texto:** os tamanhos de texto do tema passam a ter o pixel da fonte inteiro em pixels do aparelho, pela mesma conta do `--u`: `tamanho = 9,333 × round(f × devicePixelRatio) / devicePixelRatio`, com o `f` (pixels CSS por pixel da fonte) de cada token: 2, 2,5, 3, 4 e 6. O texto não precisa ter o pixel da arte (ADR-0001).
  9. **Regras para toda a arte:**
     - Nenhum sprite ampliado por `transform: scale`, `zoom` ou largura em porcentagem: maior quer dizer desenhado maior na grade (o medalhão de 20×20 é outro desenho, não o de 16×16 ampliado).
     - Sombra projetada com `drop-shadow` de 1 `--u`, na cor `--sombra` da superfície, como no protótipo.
     - `forced-color-adjust: none` na arte, para o alto contraste do Windows não apagar as molduras e os fundos.
     - O atlas é carregado cedo (`<link rel="preload">`).
  10. **Migração da arte da E-06:** um script de uso único lê as grades de letras do protótipo e grava os PNGs no contrato: a bolsa e a seta (nos dois tamanhos), a moeda, a chave do líder, a ampulheta, o espelho, o giro, a ficha, o ícone da aposta, os medalhões, as fatias das molduras e o ladrilho do tapete. Dali em diante, o PNG é a fonte, e o dono pode retocá-lo no editor.
  11. **Teste de nitidez (Playwright):** uma página só de teste, fora da navegação e fora do build de produção: ela tem um build próprio do Vite (um `--mode` só dela), que o Playwright serve em outra porta só para este teste, com um sprite xadrez de 16×16 (cores alternadas) e uma moldura de 9 fatias em posições propositalmente quebradas (centrados em caixas de largura ímpar, depois de um texto de 28 px). O teste roda nas densidades 1, 2, 2,625 e 3 (`deviceScaleFactor`), nos viewports de celular em pé (390×844), celular deitado (844×390), tablet e notebook, no Chromium e no WebKit (o WebKit entra no CI só para este teste, por causa do iPhone). O WebKit local é instalado pelo dono antes da execução (seção 2.7). Ele lê o print em pixels do aparelho e confere que toda casa do xadrez tem exatamente k×k pixels.
- **Fora:** passar as telas para o tema final e tirar os tokens provisórios (E-13); as rampas das cores de ficha (E-48); os ícones e as molduras finais do catálogo e dos personalizados (E-41); as animações quadro a quadro e os deslocamentos, que também andam em pixels inteiros da arte (E-42); os efeitos (E-43); usar a arte na mesa e no lobby de verdade (E-13, E-49 e as etapas de tela seguintes, que já nascem sobre esta base).
- **Pronto quando:**
  - o `tema.css` tem os tokens do tema final, com a Jersey 10 pelo Fontsource, e as telas do Marco 1 continuam iguais;
  - um PNG com cor fora da paleta, semitransparência, tamanho fora da grade ou cor-chave sem marcação quebra o build, com a mensagem do arquivo e do pixel (testes do gerador);
  - as 10 cores de ficha e o cinza do eliminado saem de um único desenho de cada sprite recolorível;
  - a arte da E-06 está em PNG e sai igual, pixel a pixel, à do protótipo;
  - o teste de nitidez passa no CI, no Chromium e no WebKit, nas 4 densidades e nos 4 viewports;
  - `grep` não acha sprite em SVG, `crispEdges`, nem `transform: scale` em sprite;
  - conferência do dono, que pode ficar pendente (seção 2.7): ele abriu a página de teste pelo `pnpm dev` na rede local num Android com densidade quebrada (2,625 ou 2,75) e num iPhone, e não viu pixels desiguais ao ampliar o print; no notebook, o zoom do navegador mantém a nitidez.
- **Status:** concluída ([PR #16](https://github.com/enzomurayama/pixel-pot/pull/16); conferida pelo dono em 25/12/2026)

### E-13 · Tema final, configuração da sala e começar jogo

- **Tipo:** PR
- **Branch:** `feat/ui-room-setup`
- **Depende de:** E-12, E-11, E-06, E-46, E-47
- **Regras:** SALA-04, SALA-05, SALA-06, SALA-11, SALA-15 (sem o custo da votação), CONF-02, CONF-03, CONF-04, VIS-02, VIS-04, VIS-07
- **Escopo:**
  - O tema final: as telas passam para os tokens da paleta e da fonte que a E-47 pôs no `tema.css`, e os provisórios saem. Entram as cores fixas do guia visual (seção 6): `color-scheme: only dark` e o `darkreader-lock`, para o modo escuro do aparelho não mudar as cores do jogo.
  - O lobby com as peças do guia visual (seção 8) e o medalhão de cada jogador na sua cor de ficha (VIS-07).
  - O formulário do `CONFIGURAR_SALA` no lobby, com o esquema Zod compartilhado e o aviso da SALA-05 (saldo inicial abaixo de 10 vezes o mínimo).
  - "Começar jogo" com o modal, o resumo da configuração e o saldo depois do ante.
  - O modal de confirmação reusado por todas as telas seguintes: ele guarda a `versao` da visão de quando abriu e a manda no comando. Hoje o cliente usa a versão do envio, e um modal antigo seria aceito (CONF-04).
  - Durante a partida, até a E-49, uma lista simples com a ordem e os saldos.
- **Fora:** a mesa (E-49); ações de aposta (E-15); custo da votação no formulário (E-24); catálogo no lobby (E-29); animações (E-42).
- **Pronto quando:**
  - o `tema.css` tem a paleta e a fonte da seção 11 da especificação, sem valores provisórios;
  - o `e2e/marco-2.spec.ts` começa e passa no CI nos três viewports: três jogadores, o líder configura a sala, vê o aviso da SALA-05 e começa o jogo pelo modal, e todos veem a partida;
  - um teste mostra que confirmar um modal aberto antes de outra ação é recusado;
  - no deploy, com o modo escuro do celular ligado, as cores do jogo não mudam no Chrome;
  - no deploy: o líder configura a sala e começa o jogo.
- **Status:** concluída ([PR #17](https://github.com/enzomurayama/pixel-pot/pull/17); conferida pelo dono em 25/12/2026)

### E-49 · Mesa na tela

- **Tipo:** PR
- **Branch:** `feat/ui-table`
- **Depende de:** E-13
- **Regras:** ORD-01, APO-11, VIS-01, VIS-02, VIS-04, VIS-07
- **Escopo:** separada da E-13, que estava grande demais (dono, 24/12/2026). A mesa na versão Feltro (VIS-02), no lugar da lista simples da E-13, pelo guia visual (seções 4, 5 e 8) e com a arte da E-47:
  - os outros ao redor, na borda da mesa, na ordem sorteada (ORD-01), e você no cartão de couro;
  - os saldos, o pote com o ante (APO-11) e uma pilha por jogador, cada um na sua cor de ficha (VIS-07);
  - os degraus que apertam a mesa para ela nunca rolar, de 360×640 ao notebook, em pé e deitado;
  - o lugar das ações no rodapé, ou na coluna da direita com o celular deitado, ainda vazio.
- **Fora:** as ações e a vez (E-15); a aparência de quem foi eliminado (E-17); animações (E-42).
- **Pronto quando:**
  - o `e2e/marco-2.spec.ts` confere, nos três viewports, que todos veem a mesma ordem, os saldos e o pote com o ante;
  - um teste do Playwright com 10 jogadores de apelidos de 12 caracteres confere que a página não rola em 360×640, em 640×360, no tablet e no notebook;
  - no deploy: todos veem a ordem sorteada, os saldos e o pote com o ante.
- **Status:** concluída ([PR #18](https://github.com/enzomurayama/pixel-pot/pull/18); conferida pelo dono em 25/12/2026)

### E-15 · Apostas na tela

- **Tipo:** PR
- **Branch:** `feat/ui-betting`
- **Depende de:** E-14, E-49
- **Regras:** APO-03, APO-07, APO-10, APO-12, VEN-05, CONF-02, CONF-03, CONF-04
- **Escopo:** as ações na sua vez (passar ou cobrir, aumentar, máximo ou all-in, sair), o teto, de quem é a vez e os modais com o resumo e o saldo depois da ação, pré-visualizado pelo `engine` (CONF-02, CONF-03). O aumento é sempre mostrado pelo novo total: o botão e o modal dizem "Aumentar para 50", e o modal diz também quanto sai do saldo agora ("Você paga 30"); nunca só "Aumentar 50" (APO-12). O botão máximo se chama all-in quando o teto é o saldo inteiro (APO-03). O lembrete de distribuir as cartas antes da rodada aparece no início de cada rodada (VEN-05).
- **Fora:** rodada real e liquidação (E-17); contador do prazo (E-19).
- **Pronto quando:**
  - o `e2e/marco-2.spec.ts` passa no CI com uma fase de apostas inteira: passar, aumentar, cobrir, máximo e sair, cada um pelo modal, com o saldo conferido depois;
  - no deploy, com dois celulares: cada ação passa pelo modal com o valor e o saldo depois; o all-in aparece só quando o teto é o saldo inteiro; aumentar abaixo do mínimo não é possível.
- **Status:** concluída ([PR #19](https://github.com/enzomurayama/pixel-pot/pull/19); conferida pelo dono em 25/12/2026)

### E-17 · Liquidação na tela

- **Tipo:** PR
- **Branch:** `feat/ui-settlement`
- **Depende de:** E-16, E-15
- **Regras:** VEN-01, VEN-02, VEN-03, VEN-04, VEN-06, VEN-07, APO-09, ELI-01, ELI-05, ELI-08, LID-01, SALA-14, CONF-02, CONF-03, CONF-04, VIS-07
- **Escopo:** aguardando a rodada real, iniciar a rodada real, declarar os vencedores (vários, no empate), anular a rodada, o resultado da liquidação, também na vitória automática (APO-09), a tela do `FIM` (com a vitória compartilhada da ELI-08) e a nova partida, com modal em todas as ações. Quem foi eliminado aparece em cinza (VIS-07) e vê a mesa sem ações (ELI-05); o líder eliminado mantém os controles da rodada (LID-01).
- **Fora:** prazo do turno (E-19); menu do líder (E-21); efeitos (E-34).
- **Pronto quando:**
  - o `e2e/marco-2.spec.ts` passa no CI com uma rodada com vencedor, uma com empate, uma anulada, a partida até o `FIM` por saldo e a nova partida de volta ao lobby com a mesma configuração;
  - no deploy: uma rodada vai das apostas à liquidação, com vencedor, empate e anulação; a partida chega ao `FIM` por saldo, e a nova partida volta ao lobby com a mesma configuração.
- **Status:** concluída ([PR #20](https://github.com/enzomurayama/pixel-pot/pull/20); conferida pelo dono em 25/12/2026)

### E-19 · Prazo do turno e alarme

- **Tipo:** PR (vertical)
- **Branch:** `feat/turn-deadline`
- **Depende de:** E-18, E-17
- **Regras:** ARQ-08, INA-01, INA-03, SALA-13, CONF-04 (`idComando`)
- **Escopo:** o alarme único (`this.ctx.storage.setAlarm` com o `proximoPrazo`, disparo tratado no `onAlarm`), que vira `TEMPO_ESGOTADO` e agenda o próximo prazo; a limpeza da sala depois de 1 h sem atividade (SALA-13), um prazo só do servidor, guardado no armazenamento da sala, fora do `Estado` do `engine`. Só os comandos dos jogadores contam como atividade: o `TEMPO_ESGOTADO` não conta, senão uma partida abandonada, em que os turnos expiram um depois do outro, nunca seria apagada. O servidor gera o `idComando` dos comandos do sistema. A mensagem da visão leva a hora do servidor, para o contador não depender do relógio do celular. Na tela, o contador do prazo, que fecha o modal aberto quando o tempo acaba (INA-03).
- **Fora:** prazos da votação, da presença e da fase de compras (E-23, E-26, E-30).
- **Pronto quando:**
  - testes do Durable Object com `runDurableObjectAlarm()`: o prazo do turno tira o jogador da rodada; o próximo prazo é agendado; a sala sem atividade por 1 h é apagada, e uma sala com jogadores conectados não; uma partida abandonada é apagada mesmo com os turnos expirando;
  - no deploy: deixar o tempo acabar com o modal aberto tira o jogador da rodada e fecha o modal.
- **Status:** concluída ([PR #21](https://github.com/enzomurayama/pixel-pot/pull/21); conferida pelo dono em 25/12/2026)

### E-21 · Controles do líder na tela

- **Tipo:** PR
- **Branch:** `feat/ui-leader-controls`
- **Depende de:** E-20, E-19
- **Regras:** ELI-05, ELI-06, ELI-07, INA-04, LID-01, LID-03, CONF-02, CONF-03, CONF-04, VIS-07
- **Escopo:** o menu do líder (eliminar, declarar o vencedor da partida, remover, passar a liderança), com modais e também no lobby, para remover e passar a liderança. Até a presença da E-26, o menu não mostra quem está desconectado: o servidor recusa, e a mensagem explica (LID-03). As telas de espectador e de líder eliminado. Fecha o Marco 2.
- **Fora:** votação (E-24); presença e assumir a liderança (E-26); reatribuir assento (E-27).
- **Pronto quando:**
  - o teste do Marco 2 passa no CI: três jogadores, partida sem aprimoramentos até o vencedor, passando pelo modal de confirmação;
  - o mesmo teste cobre eliminar um jogador, que vira espectador, e passar a liderança;
  - no deploy: o líder elimina um jogador, que vira espectador, e passa a liderança a outro conectado.
- **Status:** concluída ([PR #22](https://github.com/enzomurayama/pixel-pot/pull/22); conferida pelo dono em 25/12/2026)

### E-22 · Partida de teste 1

- **Tipo:** Sem PR
- **Responsável:** dono
- **Depende de:** E-21
- **Regras:** —
- **Escopo:** antes, conferir os itens de "conferência do dono pendente" das etapas do marco (seção 2.7). Depois, jogar uma partida real com os amigos no `workers.dev`, sem aprimoramentos, até o `FIM`, e registrar o que muda. Bugs e ajustes viram etapas novas deste roteiro (próximo ID livre), cada correção com um teste que falhava antes dela; uma mudança de regra [Decidido] vai para a especificação com o aval do dono. O resultado pode reordenar os marcos que ainda não começaram. Bloqueia o Marco 3.
- **Fora:** aprimoramentos (Marco 4).
- **Pronto quando:**
  - nenhuma etapa do Marco 2 tem conferência do dono pendente;
  - a partida chegou ao `FIM` no deploy;
  - o que muda está no roteiro como etapas novas, ou o Status registra que nada muda.
- **Status:** concluída (conferida pelo dono em 25/12/2026, na partida com os amigos; os ajustes da partida simulada estão na E-50)

### E-50 · Ajustes da partida de teste 1

- **Tipo:** PR
- **Branch:** `feat/first-match-tweaks`
- **Depende de:** E-21
- **Regras:** APO-11, VEN-05, SALA-14, SALA-16, VIS-02, VIS-04
- **Escopo:** os pedidos do dono depois da partida simulada de 25/12/2026.
  - **Ante:** a cobrança automática confunde quem não a vê. Um aviso pop-up a cada rodada diz quanto cada um pagou e o saldo de quem lê, antes e depois: na primeira rodada, num modal próprio, com o lembrete das cartas (VEN-05); nas outras, no modal do resultado da anterior.
  - **Inicial do medalhão:** menor em relação à ficha, num alfabeto redesenhado, sem ampliar nem reduzir sprite.
  - **Fim da partida:** o botão do líder diz que leva ao lobby, e os outros veem que é o líder quem leva a sala de volta (SALA-14).
  - **Sair da sala:** qualquer jogador sai quando quiser, por um botão no canto da tela, com modal; se for o líder, a liderança passa sozinha (SALA-16).
- **Fora:** a animação das fichas indo ao pote (E-42).
- **Pronto quando:**
  - o teste do Marco 2 confere o aviso do ante em todos os aparelhos, na primeira rodada e nas seguintes, e a volta ao lobby pelo botão novo;
  - no CI, um teste em que os jogadores e o líder saem da sala, no lobby e durante a partida;
  - no deploy, com dois celulares: o aviso do ante aparece para todos a cada rodada, e as iniciais estão num tamanho bom; o líder sai no meio da partida, e a liderança passa.
- **Status:** concluída ([PR #23](https://github.com/enzomurayama/pixel-pot/pull/23); conferida pelo dono em 25/12/2026)

---

## Marco 3: Mesa robusta

Ao fim dele: a mesa não trava com celular bloqueado, líder sumido ou aparelho trocado. Vem antes dos aprimoramentos porque o `VOTO_DUPLO` depende da votação e porque a partida de teste que calibra os preços rende mais numa mesa que não trava.

### E-23 · Votação no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-vote`
- **Depende de:** E-20, E-22
- **Regras:** INA-02, SALA-10, SALA-15 (custo da votação), CONF-03 (pré-visualização), CONF-04 (`VOTAR`)
- **Escopo:** o custo da votação na configuração (SALA-10, faixa da SALA-15); `ABRIR_VOTACAO` (só quem, depois de pagar, ainda cobre o teto; uma por turno do alvo), `VOTAR`, o prazo de 20 s com `TEMPO_ESGOTADO`, o turno do alvo pausado e o resultado com a maioria dos eleitores.
  - Os eleitores são fixados na abertura, a votação acaba quando todos votam, e é cancelada se o alvo sair da sala ou for eliminado (INA-02).
  - Cada votação tem um identificador, que vai no `VOTAR`: ele é aceito com uma `versao` antiga enquanto aquela votação estiver aberta, e recusado se for de outra (CONF-04).
  - O prazo da votação entra no `proximoPrazo` no lugar do prazo do turno, que fica pausado.
  - O custo entra na propriedade do dinheiro (seção 3). Até a E-24, o formulário da sala mantém o custo que já está na configuração.
  - **Para as telas:** a visão traz a votação aberta (o alvo, o prazo, se quem vê é eleitor e se já votou) e o resultado da última, sem os votos nem o nome de quem abriu; uma pré-visualização dá o saldo depois de abrir, ou o motivo de não poder.
- **Fora:** voto duplo (E-32); telas (E-24).
- **Pronto quando:**
  - os itens comuns das PRs do `engine`;
  - testes com nome próprio: vários votos feitos sobre a mesma `versao` valem todos; um voto de uma votação anterior é recusado; ninguém consegue abrir com os saldos iguais; um eleitor e o alvo saem da sala no meio da votação.
- **Status:** concluída ([PR #25](https://github.com/enzomurayama/pixel-pot/pull/25))

### E-24 · Votação na tela

- **Tipo:** PR
- **Branch:** `feat/ui-vote`
- **Depende de:** E-23, E-21
- **Regras:** INA-02, SALA-10, CONF-02, CONF-03, CONF-04
- **Escopo:** o campo do custo da votação no formulário da sala; abrir a votação (modal com o custo), votar (modal), o turno pausado, o contador dos 20 s e o resultado, sem mostrar os votos. Quem não pode abrir vê o motivo (saldo que não cobre o teto, ou uma votação já feita neste turno). O modal de votar continua aberto e válido quando os outros votam, e fecha quando a votação acaba.
- **Fora:** voto duplo na votação (E-34).
- **Pronto quando:**
  - o teste do Marco 3 nasce aqui (`e2e/marco-3.spec.ts`): a partir da segunda rodada, com saldos diferentes, uma votação em que todos votam, com os modais abertos ao mesmo tempo, tira o alvo da rodada; outra falha e devolve o turno;
  - no deploy, com três celulares, a partir da segunda rodada: uma votação aberta pausa o turno, passa com a maioria e tira o alvo da rodada com as apostas de volta; uma votação que falha devolve o turno com o tempo que restava.
- **Status:** concluída ([PR #26](https://github.com/enzomurayama/pixel-pot/pull/26); conferida pelo dono em 25/12/2026)

### E-25 · Presença e liderança no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-presence-leadership`
- **Depende de:** E-23
- **Regras:** INA-05 (apostas), LID-02, ARQ-08, ARQ-09 (parte do `engine`), CONF-04 (presença)
- **Escopo:** o turno de 10 s para o jogador da vez desconectado (INA-05); o comando do sistema `LIDER_OFFLINE` depois de 2 min com o líder offline e o `ASSUMIR_LIDERANCA` (LID-02); a verificação de presença a cada 30 s, em qualquer fase, enquanto houver jogador conectado, como mais um prazo do `proximoPrazo` (ARQ-09). A presença vem do `contexto`.
  - Quem volta antes de o prazo de 10 s acabar recupera o prazo original (INA-05). O prazo curto vale também quando o turno continua depois de uma votação.
  - As mudanças de presença não sobem a `versao` (CONF-04), e uma verificação que não muda nada não gera evento no log.
  - O `ASSUMIR_LIDERANCA` é recusado se o líder já voltou.
  - **No servidor, na mesma PR:** hoje o `onAlarm` transforma todo prazo em `TEMPO_ESGOTADO`. O `proximoPrazo` passa a dizer também qual comando do sistema cada prazo gera, e o servidor o aplica sem conhecer as regras. Sem isso, o deploy desta etapa poria o alarme em erro repetido até a E-26. Até lá, conectado é quem tem o WebSocket aberto.
  - **Para as telas:** a visão diz quem está conectado e se dá para assumir a liderança.
- **Fora:** o ping e o indicador de offline (E-26); a fase de compras sem esperar os desconectados (E-30).
- **Pronto quando:**
  - os itens comuns das PRs do `engine` e das que mexem no servidor;
  - testes do Durable Object: cada tipo de prazo dispara o comando certo, sem erro no alarme, e a verificação de presença não adia a limpeza da sala (SALA-13);
  - um comando feito com a `versao` de antes de uma mudança de presença é aceito.
- **Status:** concluída ([PR #27](https://github.com/enzomurayama/pixel-pot/pull/27))

### E-26 · Presença por ping

- **Tipo:** PR (vertical)
- **Branch:** `feat/presence`
- **Depende de:** E-25, E-19
- **Regras:** ARQ-09, INA-05, LID-02
- **Escopo:** o ping `"ping"` do cliente a cada 10 a 15 s, respondido com `"pong"` pelo `setWebSocketAutoResponse` registrado no `onStart`; `conectados` pelo `getWebSocketAutoResponseTimestamp` (offline depois de 30 s sem ping; `null` vale o horário da conexão); o `state` da conexão só com o id do jogador; a verificação de 30 s como prazo do alarme. Na tela: o indicador de offline no assento, o botão "assumir liderança" com modal, em qualquer fase, e o turno de 10 s. O menu do líder passa a mostrar quem está desconectado (LID-03). Uma mudança de presença chega às telas sem um comando de jogador e não fecha nem invalida um modal aberto.
- **Fora:** reatribuição de assento (E-27).
- **Pronto quando:**
  - testes do Durable Object: o jogador sem ping há mais de 30 s fica offline; a verificação de 30 s dispara pelo alarme; o `LIDER_OFFLINE` sai depois de 2 min, também no lobby e no `FIM`;
  - o teste do Marco 3 confere que um aparelho que fecha a página não derruba o modal aberto em outro;
  - no deploy, com o tempo de turno em 180 s, porque a queda pode levar até 60 s para ser notada: bloquear o celular do jogador da vez mostra o indicador de offline e encurta o turno; com o líder bloqueado por 2 min, outro jogador assume a liderança.
- **Status:** concluída ([PR #28](https://github.com/enzomurayama/pixel-pot/pull/28); conferida pelo dono em 25/12/2026)

### E-27 · Reatribuir assento

- **Tipo:** PR (vertical)
- **Branch:** `feat/seat-reassign`
- **Depende de:** E-21, E-22
- **Regras:** SALA-09, CONF-02, ARQ-11, ARQ-12
- **Escopo:** o `REATRIBUIR_ASSENTO`, só do servidor: um código de uso único em `sessoes` que, ao ser usado, invalida o token antigo e tira o assento do aparelho antigo; o link `/s/<id>#r=<codigo>`, com o código no fragmento (fora do servidor e dos logs), consumido pelo `RECONECTAR`; o modal do líder com o link e o botão de compartilhar. Fecha o Marco 3.
  - O código não expira, um novo anula o anterior, e o líder pode gerar um para qualquer assento, também o dele.
  - O código só vai para o líder que o pediu, e nunca para o log de eventos.
  - Um código usado, anulado ou que não existe tem uma mensagem própria. Onde o aparelho não compartilha, o botão copia o link.
  - Se a tabela `sessoes` mudar, a `VERSAO_ESQUEMA` sobe, mesmo com o `Estado` igual, para as salas antigas expirarem em vez de quebrar.
- **Fora:** —
- **Pronto quando:**
  - testes do Durable Object: o código vale uma vez só e invalida o token antigo só ao ser usado; um código novo anula o anterior; só o líder gera; o código não aparece em `eventos`;
  - o teste do Marco 3 passa no CI: recarregar mantém o assento, e a reatribuição por link de uso único funciona.
- **Status:** concluída ([PR #29](https://github.com/enzomurayama/pixel-pot/pull/29); conferida pelo dono em 25/12/2026)

---

## Marco 4: Aprimoramentos do catálogo

Ao fim dele: o twist jogável, com o catálogo pré-definido. Nenhuma etapa toca o servidor: o sigilo já sai pela visão de cada conexão. Os ícones ainda são provisórios.

### E-28 · Catálogo no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-catalog`
- **Depende de:** E-25
- **Regras:** ARQ-05, APR-06, APR-08, CAT-01 a CAT-13, PERS-01, PERS-05, PERS-06, PERS-08, PERS-12, VEN-07 (preços)
- **Escopo:** o aprimoramento como dado (ARQ-05), com efeitos financeiros e físicos (APR-06); o catálogo de fábrica com os 13 itens da seção 6.12; liga e desliga na configuração (PERS-01, PERS-05); a lista congelada durante a partida (PERS-06); o preço em múltiplos do mínimo, arredondado (PERS-12, VEN-07); sem nada ativo, a partida pula a fase de compras (PERS-08).
  - O padrão de uma sala nova é tudo desligado até a E-34 (seção 2.9). Até a E-30, ligar um item ainda não muda a partida.
  - Até a E-29, o formulário da sala mantém os itens que já estão na configuração.
- **Fora:** fase de compras (E-30); personalizados (E-37); telas (E-29).
- **Pronto quando:** os itens comuns das PRs do `engine`.
- **Status:** concluída ([PR #31](https://github.com/enzomurayama/pixel-pot/pull/31))

### E-29 · Catálogo no lobby

- **Tipo:** PR
- **Branch:** `feat/ui-catalog-toggle`
- **Depende de:** E-28, E-21
- **Regras:** PERS-01, PERS-05, PERS-06, PERS-12, CONF-02
- **Escopo:** o catálogo no lobby com liga e desliga, o botão que liga ou desliga todos (PERS-01), o preço como "2x = 20", a moldura dos oficiais, os ícones provisórios e o resumo dos aprimoramentos ativos no modal de começar o jogo.
- **Fora:** ícones e molduras finais (E-41); personalizados (E-38).
- **Pronto quando:**
  - no deploy: o líder liga e desliga aprimoramentos, os preços acompanham a mudança do valor mínimo, e o modal de começar mostra os ativos.
- **Status:** concluída ([PR #32](https://github.com/enzomurayama/pixel-pot/pull/32); conferida pelo dono em 25/12/2026)

### E-30 · Fase de compras no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-shop-phase`
- **Depende de:** E-28
- **Regras:** APR-01, APR-04, APR-05, APR-09, APR-11, APR-15, APR-16 (alvo na compra), APR-18, INA-01 (compras), INA-05 (compras), CONF-03 (antes da revelação), CONF-04 (compras)
- **Escopo:** a fase de compras simultânea, com `COMPRAR` e `NAO_COMPRAR`, no máximo uma compra por rodada (APR-04) e saldo suficiente (APR-18); o prazo da fase (INA-01), que fecha assim que os conectados escolheram (INA-05); o sigilo nas visões (APR-09); a revelação (APR-11); a lista de efeitos físicos a cumprir (APR-15). A propriedade do sigilo entra aqui.
  - Cada fase de compras tem um identificador, que vai no `COMPRAR` e no `NAO_COMPRAR`: eles são aceitos com uma `versao` antiga enquanto aquela fase estiver aberta (CONF-04). O alvo "um jogador" nunca é o próprio comprador (APR-02).
  - O teto (APO-07) e o prazo do primeiro turno passam a ser calculados quando a fase de compras fecha.
  - Um comando de presença pode fechar a fase (INA-05). Nesse caso, a `versao` sobe, o evento vai para o log e todos recebem a visão nova, ao contrário das outras mudanças de presença.
  - Quem sai da sala, é removido ou é eliminado durante as compras deixa de ser esperado. Se a rodada acaba antes da revelação, o resultado dela leva as compras (APR-11).
  - A propriedade do sigilo: duas partidas que só diferem nas compras alheias dão a mesma visão até a revelação, menos o teto, o vazamento aceito na APR-09. As pré-visualizações usam o saldo visível dos outros (CONF-03).
  - O custo das compras entra na propriedade do dinheiro (seção 3).
  - **Para as telas:** a visão traz a fase de compras aberta (o identificador, o prazo, quem já escolheu), a própria compra e, depois da revelação, todas; uma pré-visualização dá o saldo depois de cada compra, ou o motivo de não poder.
- **Fora:** a resolução dos efeitos (E-32); a liquidação com efeitos (E-33); telas (E-31).
- **Pronto quando:**
  - os itens comuns das PRs do `engine`, com a propriedade do sigilo passando;
  - testes com nome próprio: várias compras feitas sobre a mesma `versao` valem todas; uma compra de uma fase anterior é recusada; a queda de quem faltava escolher fecha a fase; sem ninguém conectado, ela espera o prazo;
  - um teste do Durable Object em que o alarme da presença fecha a fase de compras e o do prazo também.
- **Status:** concluída ([PR #33](https://github.com/enzomurayama/pixel-pot/pull/33))

### E-31 · Fase de compras na tela

- **Tipo:** PR
- **Branch:** `feat/ui-shop-phase`
- **Depende de:** E-30, E-29
- **Regras:** APR-04, APR-09, APR-11, APR-15, CONF-02, CONF-03, CONF-04, VIS-02
- **Escopo:** a fase de compras (lista, alvo, modal com o custo, o alvo e o efeito, "não comprar", prazo); o saldo dos outros como antes das compras; a revelação com os banners dos efeitos físicos (APR-15); a lista "efeitos a cumprir" e o modal do líder ao iniciar a rodada real com essa lista.
  - A lista de aprimoramentos rola dentro do próprio painel; a tela do jogo, não (VIS-02).
  - O modal de compra continua aberto e válido quando os outros escolhem, e fecha quando a fase acaba.
  - Antes da revelação, os modais que mostram o saldo dos outros levam o aviso "sem contar as compras secretas" (CONF-03).
- **Fora:** o visual dos efeitos financeiros (E-34).
- **Pronto quando:**
  - o teste do Marco 4 nasce aqui (`e2e/marco-4.spec.ts`), com o catálogo ligado pelo líder: dois jogadores compram com os modais abertos ao mesmo tempo, e o outro contexto só vê as compras na revelação;
  - no deploy, com dois celulares: as compras ficam secretas até a revelação, os banners aparecem para todos, e o modal do líder repete os efeitos a cumprir.
- **Status:** concluída ([PR #34](https://github.com/enzomurayama/pixel-pot/pull/34); conferida pelo dono em 25/12/2026)

### E-32 · Resolução das compras no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-shop-resolution`
- **Depende de:** E-30
- **Regras:** EFE-03, EFE-04, EFE-05, EFE-06, EFE-07, EFE-08, EFE-09, EFE-11, EFE-12, APR-02, APR-10, APR-14, APR-16, APR-17
- **Escopo:** a resolução ao fechar a fase de compras, na ordem da EFE-08: escudo, reflexo, sabotagem, bloquear aumento e voto duplo (EFE-11 na contagem da votação); os quatro tipos de alvo (APR-02); o aviso privado ao alvo (APR-10); as compras repetidas (APR-14); o alvo e o comprador que saem da rodada (APR-16, APR-17).
  - A resolução vale também para os efeitos físicos: a lista a cumprir sai na ordem do catálogo, com quem participa de cada um, sem os anulados e sem os repetidos (APR-14, APR-15).
  - O peso do voto duplo é fixado na abertura da votação, como os eleitores (INA-02).
  - **Para as telas:** a visão avisa em privado quem está com o aumento bloqueado, sem dizer quem comprou, e `acoesDeAposta` já vem sem o aumento e o máximo; a revelação diz o que aconteceu com cada compra (valeu, anulada, refletida, sabotada, sem efeito). Antes dela, a visão do sabotado é igual à de quem não foi (EFE-09), também na votação.
- **Fora:** bônus e seguro (E-33); telas (E-34).
- **Pronto quando:** os itens comuns das PRs do `engine`.
- **Status:** concluída ([PR #35](https://github.com/enzomurayama/pixel-pot/pull/35))

### E-33 · Efeitos na liquidação no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-settlement-effects`
- **Depende de:** E-32
- **Regras:** EFE-01, EFE-02, EFE-10, APR-12, APR-13, VEN-07 (efeitos)
- **Escopo:** o seguro e o bônus de vitória na liquidação, na ordem completa da APR-13, com os valores arredondados para baixo (VEN-07). A propriedade do dinheiro vira "só o `BONUS_VITORIA` cria dinheiro" (APR-12).
  - O bônus vale também na vitória automática (EFE-10); o seguro não, porque não sobra nenhum perdedor (glossário).
  - **Para as telas:** o resultado da rodada separa a parte do pote, o seguro e o bônus de cada um, e as pré-visualizações de declarar os vencedores já contam os dois.
- **Fora:** telas (E-34); histórico (E-35).
- **Pronto quando:** os itens comuns das PRs do `engine`, com a nova propriedade do dinheiro passando.
- **Status:** concluída ([PR #36](https://github.com/enzomurayama/pixel-pot/pull/36))

### E-34 · Efeitos na tela

- **Tipo:** PR
- **Branch:** `feat/ui-effects`
- **Depende de:** E-33, E-31, E-24
- **Regras:** APR-10, EFE-01, EFE-02, EFE-03, EFE-04, EFE-05, EFE-06, EFE-07, EFE-11
- **Escopo:** o visual da E-32 e da E-33: o aviso privado ao alvo (APR-10), o "aumentar" bloqueado, o voto duplo na votação, escudo, sabotagem ("sabotada") e reflexo na revelação, bônus e seguro na liquidação.
  - A lista de efeitos a cumprir mostra quem participa de cada um (APR-15).
  - Antes da revelação, a tela diz "você comprou", e não que o efeito está valendo (EFE-09).
  - O catálogo passa a vir **ligado** numa sala nova (PERS-01, seção 2.9), e os testes dos Marcos 1 a 3 e os do servidor que não tratam de compras passam a desligá-lo.
- **Fora:** animações e efeitos finais (E-42, E-43).
- **Pronto quando:**
  - o teste do Marco 4 cobre um cadeado, com o aviso só para o alvo, e um seguro ou um bônus na liquidação;
  - uma sala nova começa com o catálogo ligado;
  - no deploy: cada tipo de efeito aparece para quem deve, no momento certo.
- **Status:** concluída ([PR #37](https://github.com/enzomurayama/pixel-pot/pull/37); conferida pelo dono em 25/12/2026)

### E-35 · Histórico da partida

- **Tipo:** PR (vertical)
- **Branch:** `feat/match-history`
- **Depende de:** E-33, E-34
- **Regras:** ARQ-04, ARQ-07, APR-09, APR-15
- **Escopo:** o `engine` mantém no `Estado` um `historico` público da partida atual (apostas, compras reveladas, efeitos físicos, vencedores, eliminações), filtrado pela `visaoDoJogador` e limitado às últimas 20 rodadas (ARQ-04); a tabela `eventos` fica só para depurar e reproduzir partidas, porque o log cru vazaria os `COMPRAR` secretos. Na tela, a gaveta do histórico. Fecha o Marco 4.
- **Fora:** —
- **Pronto quando:**
  - os itens comuns das PRs do `engine`;
  - o teste do Marco 4 passa no CI: rodada com compra secreta, e o outro contexto só a vê na revelação e, depois dela, no histórico;
  - um teste do `engine` em que a 21ª rodada tira a mais antiga do histórico.
- **Status:** concluída ([PR #38](https://github.com/enzomurayama/pixel-pot/pull/38); conferida pelo dono em 25/12/2026)

### E-36 · Partida de teste 2

- **Tipo:** Sem PR
- **Responsável:** dono
- **Depende de:** E-35
- **Regras:** CAT-01 a CAT-13
- **Escopo:** jogar uma partida real com os amigos no `workers.dev`, com aprimoramentos, e registrar o que muda, como na E-22. Inclui a revisão dos preços do catálogo (seção 6.12): os preços novos vão para a especificação com o aval do dono, e a troca dos dados no `engine` vira uma etapa nova. Bloqueia o Marco 5. O protótipo dos sons (E-40) pode correr junto.
- **Fora:** personalizados (Marco 5).
- **Pronto quando:**
  - a partida chegou ao `FIM` no deploy;
  - os preços foram revistos e, se mudaram, estão na seção 6.12;
  - o que muda está no roteiro como etapas novas, ou o Status registra que nada muda.
- **Status:** concluída (conferida pelo dono em 25/12/2026, na partida com os amigos, que chegou ao `FIM` no deploy; nenhum bug encontrado, os preços do catálogo ficam como estão por enquanto, e nada muda)

---

## Marco 5: Personalizados

Ao fim dele: o líder cria os próprios aprimoramentos.

### E-37 · Personalizados no `engine`

- **Tipo:** PR
- **Branch:** `feat/engine-custom-upgrades`
- **Depende de:** E-35, E-36
- **Regras:** PERS-02, PERS-03, PERS-04, PERS-05, PERS-06, PERS-07, PERS-09, PERS-10, PERS-11, APR-15, APR-19
- **Escopo:**
  - Os personalizados dentro do `CONFIGURAR_SALA`, físicos e financeiros (só com os tipos de efeito existentes e os alvos que cada um permite, PERS-04), com o esquema Zod compartilhado: preço inicial de 1x (PERS-07), os limites, a limpeza do texto e o nome único da PERS-09, a origem `"personalizado"` (moldura genérica, PERS-10) e o ícone e a cor escolhidos (PERS-11). Criar, editar e excluir são a mesma mudança da lista, só no lobby (PERS-06).
  - A descrição do financeiro, montada pelo `engine` a partir do tipo, do alvo e do percentual (PERS-03).
  - Toda busca de um aprimoramento pelo id passa a olhar o catálogo **e** os personalizados da sala: no `engine` (compras, resolução, liquidação, prévias) e no cliente, que hoje só procuram no `CATALOGO`. Nas listas, os personalizados vêm depois do catálogo, na ordem em que foram criados (APR-15).
  - O limite de tamanho da mensagem no servidor comporta a configuração mais longa possível.
- **Fora:** formulário (E-38).
- **Pronto quando:**
  - os itens comuns das PRs do `engine`;
  - um teste do `engine` joga uma rodada com um físico e um financeiro personalizados, da compra ao histórico;
  - um teste do servidor aceita a configuração com 20 personalizados e os textos no limite.
- **Status:** concluída ([PR #43](https://github.com/enzomurayama/pixel-pot/pull/43))

### E-38 · Personalizados na tela

- **Tipo:** PR
- **Branch:** `feat/ui-custom-upgrades`
- **Depende de:** E-37, E-29
- **Regras:** PERS-02, PERS-03, PERS-05, PERS-06, PERS-07, PERS-09, PERS-10, PERS-11, PERS-12, APR-19
- **Escopo:** o formulário do personalizado (físico ou financeiro, tipo e parâmetro, alvo, preço em passos de 0,5x com o aviso, nome até 30 caracteres, no máximo 20 por sala; a descrição até 140 é escrita pelo líder no físico e só mostrada no financeiro, PERS-03); o ícone entre os 10 genéricos da E-41, desenhados aqui em versão provisória, e a cor dele entre as 10 de ficha (PERS-11); a moldura genérica, também provisória (PERS-10); editar, desligar e excluir, com confirmação (PERS-02); o personalizado, com o ícone e a descrição, em todo lugar que hoje mostra um oficial (APR-19); o texto sempre exibido como texto, nunca como HTML. Fecha o Marco 5.
- **Fora:** ícones e molduras finais (E-41).
- **Pronto quando:**
  - o teste do Marco 5 passa no CI: o líder cria um físico e um financeiro, edita um deles e exclui um terceiro, e os dois são comprados e aparecem, com a descrição, na revelação e no histórico;
  - um nome ou uma descrição com HTML aparece como texto, com teste;
  - no deploy, conferido pelo dono: o formulário no celular com o teclado aberto, a lista com 13 oficiais e 20 personalizados numa tela pequena, e os personalizados fáceis de distinguir dos oficiais.
- **Status:** concluída ([PR #44](https://github.com/enzomurayama/pixel-pot/pull/44); conferência do dono pendente: o formulário no celular com o teclado aberto, a lista com 13 oficiais e 20 personalizados numa tela pequena, e os personalizados fáceis de distinguir dos oficiais)

### E-51 · Aposta com o ante

- **Tipo:** PR
- **Branch:** `feat/bet-with-ante`
- **Depende de:** E-38
- **Regras:** APO-13, APO-07, APO-11, APO-12, CONF-03
- **Escopo:** pedido do dono depois de uma partida de teste: a aposta ao lado da ficha não contava o ante e ficava menor que o dinheiro que saiu do saldo.
  - A aposta mostrada, no seu cartão e nos assentos dos outros, é o ante mais as apostas da rodada.
  - Todo total segue a mesma conta: o novo total do aumento, a faixa dele, os modais de cobrir e de máximo e as apostas do histórico.
  - Os botões "Cobrir" e "Máximo" (ou "All-in") dizem quanto sai do saldo.
- **Fora:** mudar as regras das apostas ou o `engine`, que continua a contar o ante à parte.
- **Pronto quando:**
  - o teste do Marco 2 confere que o saldo e a aposta somam o saldo do começo da rodada, para quem apostou e para os outros;
  - no deploy, conferido pelo dono: numa rodada com aumentos, o valor ao lado da ficha é o que saiu do saldo.
- **Status:** concluída ([PR #45](https://github.com/enzomurayama/pixel-pot/pull/45); conferência do dono pendente: numa rodada com aumentos, o valor ao lado da ficha é o que saiu do saldo)

### E-52 · O contador junto de quem age

- **Tipo:** PR
- **Branch:** `feat/turn-timer-owner`
- **Depende de:** E-51
- **Regras:** INA-06, INA-01, INA-02, INA-03, APR-04, VIS-02
- **Escopo:** pedido do dono depois de uma partida de teste: o contador no cartão de todos confundia quem não tinha a vez. A decisão está na INA-06.
  - O seu cartão só mostra tempo na sua vez.
  - O tempo do turno de outro aparece em cima do assento dele, com a seta.
  - Nas compras e na votação, quem já agiu vê o tempo ao lado de quem falta.
- **Fora:** o som e a vibração da vez (E-44).
- **Pronto quando:**
  - o teste do Marco 2 confere onde o tempo aparece para quem tem a vez e para os outros, e o do Marco 3, durante uma votação;
  - a mesa continua sem rolagem nos três viewports;
  - no deploy, conferido pelo dono com os amigos: ninguém confunde o tempo do outro com o próprio.
- **Status:** concluída ([PR #46](https://github.com/enzomurayama/pixel-pot/pull/46); conferência do dono pendente: com os amigos, ninguém confunde o tempo do outro com o próprio)

### E-53 · Manual do jogo no lobby

- **Tipo:** PR
- **Branch:** `feat/how-to-play`
- **Depende de:** E-52
- **Regras:** SALA-17, VIS-02
- **Escopo:** pedido do dono: uma página de regras, como um manual do jogo, aberta no lobby. Diz as regras da seção 6 da especificação em linguagem de quem joga, com os números da sala.
- **Fora:** abrir o manual durante a partida; regras de jogos de cartas.
- **Pronto quando:**
  - um teste abre o manual no lobby, como líder e como visitante, nos três viewports, e confere que ele usa os números da sala;
  - no deploy, conferido pelo dono: o texto está certo e fácil de ler no celular.
- **Status:** concluída ([PR #47](https://github.com/enzomurayama/pixel-pot/pull/47); conferência do dono pendente: o texto do manual está certo e fácil de ler no celular)

---

## Marco 6: Acabamento

Ao fim dele: o MVP no ar. O agente gera a arte com `codixel` e `pixelfx`, seguindo o `docs/guia-visual.md` (PNG na grade de 16×16, no contrato e no gerador da E-47, [ADR-0001](adr/0001-sprites-em-png-com-cores-chave.md); efeitos em código); o dono revisa no celular e pede ajustes na própria PR. Cada "Pronto quando" é conferido à mão num Android e num iPhone, além do `check`. Não há partida de teste 3, porque o Acabamento não muda regra.

### E-39 · Revisão das skills `pixelfx` e `codixel`

- **Tipo:** Sem PR
- **Responsável:** agente, com o aval do dono
- **Depende de:** —
- **Regras:** —
- **Escopo:** o agente lê o `SKILL.md` e os scripts de `pixelfx` e `codixel` e aponta o que é arriscado. Com o aval do dono, instala as duas só neste projeto, em `.claude/skills/`, fora do git, e as remove depois do último uso (decisão do dono em 27/12/2026; antes, elas iriam para o repositório de skills). A seção 11.1 da especificação passa a dizer isso.
- **Fora:** `pixel-art-animator` e `css-animation-skill`, que ficam de fora.
- **Pronto quando:**
  - o dono aprovou a revisão;
  - as duas skills estão instaladas em `.claude/skills/`, e o git as ignora;
  - a seção 11.1 está atualizada.
- **Status:** concluída (revisadas em 27/12/2026, sem nada malicioso encontrado; as cópias locais ficaram sem a seção do `pixelfx` que oferecia publicar o jogo e instalar o programa do Patch, e sem a galeria)

### E-40 · Protótipo dos sons

- **Tipo:** Protótipo
- **Branch:** `prototype/sounds`
- **Depende de:** —
- **Regras:** VIS-04, VIS-05
- **Escopo:** uma página com 3 a 4 candidatos do jsfxr para cada um dos 13 sons do `tocarSom`: `aposta` (cobrir ou aumentar), `passar`, `sair`, `sua-vez`, `compra`, `revelacao`, `efeito`, `votacao`, `prazo-acabando`, `vitoria-rodada`, `eliminacao`, `vitoria-partida` e `erro`. O dono escolhe com os amigos no celular. A tabela escolhida vai para a VIS-05 num commit de documentação na `main`, que também marca o Status. Pode correr a qualquer momento, até junto da E-36.
- **Fora:** tocar os sons no app (E-44).
- **Pronto quando:**
  - a VIS-05 tem a tabela dos 13 nomes com o som escolhido para cada um;
  - os 13 arquivos `.wav` escolhidos estão guardados para a E-44;
  - a branch `prototype/sounds` está no GitHub, sem PR.
- **Status:** concluída (escolha provisória do agente em 28/12/2026, seção 2.12; a branch `prototype/sounds` está no GitHub, sem PR; conferência do dono pendente: ouvir os candidatos com os amigos no celular e trocar os que quiser)

### E-41 · Ícones e molduras

- **Tipo:** PR
- **Branch:** `feat/art-icons`
- **Depende de:** E-39, E-38, E-47
- **Regras:** VIS-01, VIS-02, VIS-04, PERS-10, PERS-11
- **Escopo:** os 13 ícones dos oficiais (um por CAT), sobre a moldura dos oficiais; a moldura dos oficiais e a moldura genérica dos personalizados (PERS-10); os 10 ícones genéricos da PERS-11 (poção, bola de cristal, caveira, avião de papel, relógio, coração, troféu, lixeira, estrela, pato, escolhidos pelo dono em 27/12/2026; sem a chave do líder nem a moeda do pote), separados dos oficiais para um personalizado nunca parecer oficial. Substituem os provisórios da E-29, da E-31 e da E-38.
- **Fora:** sprites animados (E-42).
- **Pronto quando:**
  - o catálogo, a fase de compras e o formulário do personalizado mostram os ícones finais em escala inteira, sem borrar;
  - `grep` não acha ícone provisório.
- **Status:** concluída ([PR #54](https://github.com/enzomurayama/pixel-pot/pull/54); conferência do dono pendente: num Android e num iPhone, os ícones e as duas molduras)

### E-42 · Animações da mesa

- **Tipo:** PR
- **Branch:** `feat/table-animations`
- **Depende de:** E-39, E-35, E-47
- **Regras:** VIS-01, VIS-02, VIS-03
- **Escopo:** os sprites animados quadro a quadro (ficha girando, pote, explosão de efeito) e os deslocamentos com o Motion (fichas indo ao pote, banners entrando), com springs e `prefers-reduced-motion`. O Motion entra aqui.
  Os deslocamentos andam em pixels inteiros da arte (múltiplos de `--u`, encaixados como na E-47), para a arte não borrar no meio do caminho.
- **Fora:** tremor, piscar e partículas (E-43).
- **Pronto quando:**
  - num Android intermediário, sem engasgo visível numa rodada;
  - com "reduzir movimento" ligado no sistema, só fade;
  - só `transform` e `opacity` animados (conferido na revisão).
- **Status:** concluída ([PR #57](https://github.com/enzomurayama/pixel-pot/pull/57); conferência do dono pendente: num Android intermediário, uma rodada sem engasgo visível, a opção de menos movimento e a arte da ficha, da moeda e da explosão)

### E-43 · Efeitos do jogo

- **Tipo:** PR
- **Branch:** `feat/game-effects`
- **Depende de:** E-42
- **Regras:** VIS-02
- **Escopo:** com `pixelfx`, os efeitos de vitória (piscar), de eliminação (tremor de tela) e de aprimoramento (explosão na revelação) e as partículas no pote.
- **Fora:** sons (E-44).
- **Pronto quando:**
  - num Android intermediário, sem engasgo visível numa rodada;
  - com "reduzir movimento" ligado no sistema, sem tremor nem partículas, só fade;
  - só `transform` e `opacity` animados (conferido na revisão).
- **Status:** concluída ([PR #58](https://github.com/enzomurayama/pixel-pot/pull/58); conferência do dono pendente: num Android intermediário, uma rodada sem engasgo visível, e o piscar da vitória, o tremor da eliminação e as faíscas)

### E-44 · Sons

- **Tipo:** PR
- **Branch:** `feat/sounds`
- **Depende de:** E-40, E-35
- **Regras:** VIS-02, VIS-04, VIS-05
- **Escopo:** o Howler e a tabela do `tocarSom` com os 13 arquivos da E-40. Quem ouve cada som: a ação de alguém (`aposta`, `passar`, `sair`, `compra`, `erro`) toca só no celular de quem agiu; o que é só para você (`sua-vez`, `prazo-acabando`) toca só no do jogador da vez; os eventos da mesa (`revelacao`, `efeito`, `votacao`, `vitoria-rodada`, `eliminacao`, `vitoria-partida`) tocam em todos. Espectadores e o líder eliminado ouvem só os eventos da mesa. O botão de som liga e desliga no cabeçalho da sala, por aparelho (`localStorage`), começando ligado; o áudio destrava no primeiro toque.
- **Fora:** vibração em "sua vez" (depois do MVP).
- **Pronto quando:**
  - com dois aparelhos, cada som toca no evento certo e só nos celulares certos;
  - o botão desliga o som e lembra a escolha depois de recarregar;
  - no iPhone, o som toca depois do primeiro toque.
- **Status:** concluída ([PR #59](https://github.com/enzomurayama/pixel-pot/pull/59); conferência do dono pendente: ouvir os sons em dois celulares e, no iPhone, depois do primeiro toque; conferir o botão e o espaço dele)

### E-45 · Wake Lock

- **Tipo:** PR
- **Branch:** `feat/wake-lock`
- **Depende de:** E-41, E-43, E-44
- **Regras:** — (seção 10 da especificação)
- **Escopo:** o Wake Lock, ativo enquanto a página da sala (`/s/:id`) estiver visível, do lobby ao `FIM`, pedido de novo no `visibilitychange`, sem botão; a tela inicial não o pede.

  As skills `codixel` e `pixelfx` (E-39) saem de `.claude/skills/` depois que o dono aprovar a arte da E-42 e da E-43 (seção 2.12).

  É a última etapa: o MVP está no ar quando ela é mesclada.
- **Fora:** vibração em "sua vez" (depois do MVP).
- **Pronto quando:**
  - no Android e no iPhone, a tela não apaga em 5 min com a sala aberta.
- **Status:** concluída ([PR #60](https://github.com/enzomurayama/pixel-pot/pull/60); conferência do dono pendente: deixar a sala aberta por 5 min num Android e num iPhone)
