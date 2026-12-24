# Estratégia de testes por etapa

Type: grilling
Status: resolved
Blocked by: 05

## Question

O que cada PR precisa trazer de testes (unitários do `engine`, propriedades com fast-check, Durable Object com `vitest-pool-workers`, Playwright) e a partir de qual marco os testes de ponta a ponta entram.

## Answer

Resolvido no grilling de 23/12/2026; todas as recomendações foram aceitas.

1. **Camadas:** exemplos e propriedades no `engine` (Vitest + fast-check), Durable Object no runtime real (`@cloudflare/vitest-plugin`), ponta a ponta com Playwright. O cliente não tem testes de componente: a lógica do store e dos seletores fica em funções testadas com Vitest puro, e as telas são cobertas pelo Playwright.
2. **Rastreabilidade:** toda PR do `engine` traz pelo menos um teste de exemplo por regra do campo Regras, com o ID no nome (`describe("APO-07 teto da menor pilha", …)`), e um teste com nome próprio para cada linha da seção 7 que a etapa cobre. O "Pronto quando" diz "todas as regras do campo Regras e as linhas da seção 7 correspondentes têm teste", conferido com `grep` pelo ID na revisão, sem script.
3. **Propriedades (fast-check):** entram na primeira PR do `engine` com comandos de partida (Marco 2), com um gerador de sequências de comandos válidos e três propriedades: dinheiro total constante, saldo ≥ 0 (APR-07) e determinismo (mesma semente e mesmos comandos, mesmo estado; ARQ-02). Cada PR que acrescenta comandos ou tipos de efeito estende o gerador. A propriedade do dinheiro vira "só o `BONUS_VITORIA` cria dinheiro" (APR-12) quando o EFE-01 entra; o sigilo (APR-09: `visaoDoJogador` não vaza compras alheias antes da revelação) entra com a PR das visões, no Marco 4. Padrão de 100 execuções por propriedade no CI, sem rodada noturna; uma falha vira teste de exemplo fixo com a semente e o contraexemplo reduzido.
4. **Durable Object:** toda PR que mexe no servidor traz testes com `@cloudflare/vitest-plugin` do que ela toca: `estado` e `eventos` na mesma transação (ARQ-11), estado relido do SQLite depois de recriar a instância (hibernação, T-01), prazos com `runDurableObjectAlarm()` (ARQ-08), handshake recusando versão incompatível (ARQ-10), `versaoEsquema` desconhecida levando a "sala expirou" (ARQ-12). Prazos e tempo são testados só aqui e no `engine`, nunca no Playwright.
5. **Ponta a ponta:** o Playwright entra no Marco 1, na PR que liga o cliente ao servidor. Roda no CI contra o build local (`workerd` do plugin de Vite), dentro do job `check`, bloqueando o merge; só Chromium, com viewport de celular e vários contextos. ⚠ Em 23/12/2026 o dono pediu a interface responsiva também no tablet e no notebook: a partir da E-46, os testes de marco rodam também nesses dois viewports. Vale o texto do roteiro. Não há teste contra o deploy: as partidas de teste fazem esse papel.
6. **Um teste de ponta a ponta por marco**, escrito na PR que fecha o marco e mantido verde por todas as seguintes (as PRs intermediárias não precisam acrescentar):

   | Marco | Teste |
   |---|---|
   | 1. Esqueleto no ar | Dois contextos: criar a sala, entrar com o apelido, ver o lobby |
   | 2. Mesa jogável | Três jogadores, partida sem aprimoramentos até o vencedor, passando pelo modal de confirmação (CONF-02) |
   | 3. Mesa robusta | Recarregar mantém o assento (token) e a reatribuição por link de uso único funciona (SALA-09); presença e liderança ficam nos testes do Durable Object |
   | 4. Aprimoramentos do catálogo | Rodada com compra secreta: o outro contexto só a vê na revelação (APR-09) |
   | 5. Personalizados | O líder cria um aprimoramento e ele aparece na fase de compras |
   | 6. Acabamento | Nenhum novo; PWA instalável e Wake Lock conferidos à mão num celular, registrados no "Pronto quando" |

7. **Cobertura (Istanbul):** o `engine` exige 90% de linhas e de ramos no CI a partir da primeira PR do `engine`; servidor e cliente só geram o relatório, sem mínimo.
8. **Quando cada ferramenta entra:** com o primeiro teste real que a usa. Vitest e o job `check` na primeira PR; `@cloudflare/vitest-plugin` com o primeiro código do Durable Object; fast-check com a primeira PR de comandos; Playwright com o teste do lobby. O conteúdo exato da primeira PR fica com [Conteúdo da primeira PR](07-conteudo-da-primeira-pr.md).
9. **Regressões:** toda correção de bug traz um teste que falhava antes dela. Os bugs de uma partida de teste viram etapas do roteiro, com esse teste no "Pronto quando". Etapas Sem PR, Protótipo e de documentação não exigem testes.
10. **Nomes dos testes** em português, com o ID da regra (`"APO-07 recusa aumento acima do teto"`); commits e PRs continuam em inglês.

Onde fica: o ticket "Montar o roteiro" resume esta estratégia no cabeçalho de `docs/roteiro-mvp.md` (as etapas só citam o que lhes cabe no "Pronto quando") e acerta a linha "Testes" da seção 10 da especificação (Chromium só, mínimo de 90% no `engine`). Nenhum termo novo do domínio; sem ADR (é fácil de reverter).
