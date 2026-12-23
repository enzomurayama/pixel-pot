# Divisão do engine em PRs

Type: grilling
Status: resolved
Blocked by: 05, 06

## Question

Em quais etapas (PRs) as regras da seção 6 são divididas dentro do `packages/engine`, e em que ordem?

## Answer

Resolvido no grilling de 23/12/2026; todas as recomendações foram aceitas. Os rótulos `E-A` a `E-M` são provisórios: os IDs `E-xx` definitivos saem em "Montar o roteiro".

1. **Fronteira entre o `engine` e o servidor:**
   - **No `engine` (puro):** o tipo `Estado`, os comandos de jogo, a checagem da `versao` do CONF-04, os prazos guardados no estado e o cálculo do próximo prazo (ARQ-08), `visaoDoJogador` (ARQ-07), a função de arredondamento (VEN-07) e os esquemas Zod do estado (ARQ-12) e da configuração (SALA-15, compartilhado com o formulário).
   - **Só no servidor:** token e `RECONECTAR` (SALA-08), o link de uso único do `REATRIBUIR_ASSENTO` (SALA-09), o ID aleatório da sala (SALA-12), a limpeza depois de 1 h (SALA-13), o log de eventos (ARQ-04, ARQ-11) e o descarte de `idComando` repetido (CONF-04), procurado na tabela `eventos`. Essas partes vão para [Divisão do servidor e da interface em etapas](09-divisao-do-servidor-e-da-interface-em-etapas.md). O `engine` não conhece token nem aparelho, só ids de jogador.
2. **Contexto injetado:** o servidor passa em todo comando, inclusive nos do sistema, um `contexto { agora, conectados, semente? }`. O `engine` nunca descobre a hora, a sorte nem a presença sozinho (ARQ-02); a presença é medida pelo servidor (ARQ-09) e usada nas regras SALA-11, LID-02, LID-03, INA-02 e INA-05.
3. **Interface do núcleo,** fixada na primeira etapa e estendida pelas seguintes:
   - `estadoInicial(idSala)`
   - `aplicar(estado, comando, contexto) → { ok: true, estado } | { ok: false, erro }`, com `erro` como código estável (`"APELIDO_EM_USO"`, `"VERSAO_ANTIGA"`…), traduzido pelo cliente; nenhum texto em português dentro do `engine`.
   - `visaoDoJogador(estado, idJogador)`, `proximoPrazo(estado)`, `esquemaEstado` e `VERSAO_ESQUEMA`.
   - `aplicar` não devolve eventos separados: o evento do ARQ-04 é o próprio comando aplicado.
4. **Criação da sala:** não há comando "criar sala". O servidor chama `estadoInicial` com a configuração padrão da SALA-15, e o primeiro `ENTRAR` vira o líder (SALA-01); só o criador tem o link nesse momento. A configuração é ajustada depois, no lobby, com `CONFIGURAR_SALA`.
5. **Ajuste do ticket [Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md):** SALA-01 a 03 vão para o Marco 1, porque o fim dele é criar a sala, entrar com o apelido e ver o lobby. O Marco 2 fica com SALA-04 a 07, 11, 14 e 15. Por isso, a etapa E-A é a primeira PR do `engine` com regras: exige 90% de cobertura e espera a etapa de documentação, mas não tem fast-check, porque não tem comandos de partida.
6. **As etapas do `engine`, nesta ordem:**

   | | Marco | Branch | Escopo | Regras |
   |---|---|---|---|---|
   | E-A | 1 | `feat/engine-core-lobby` | Núcleo (item 3), `ENTRAR`, `TROCAR_APELIDO`, esquema Zod do estado, visão de lobby | SALA-01 a 03, CONF-04 (versão), ARQ-02, ARQ-07, ARQ-12 (esquema) |
   | E-B | 2 | `feat/engine-game-start` | `CONFIGURAR_SALA`, `COMECAR_JOGO`, sorteio com semente, ante; o fast-check entra aqui, com o gerador e as propriedades de [Estratégia de testes por etapa](06-estrategia-de-testes-por-etapa.md) | SALA-04 a 07, 11, 15 (sem o custo da votação), ORD-01, APO-11 |
   | E-C | 2 | `feat/engine-betting` | Passar, cobrir, aumentar, máximo, sair; turnos; teto | APO-01 a 07, 10, 12, ORD-03 |
   | E-D | 2 | `feat/engine-settlement` | Rodada real, declarar vencedores, anular, liquidação sem efeitos, eliminação por saldo, `FIM`, `NOVA_PARTIDA` | APO-09, VEN-01 a 07, ORD-02, ORD-04, ELI-01, 02, 08, APR-13 (passos 2, 4 e 5), SALA-14 |
   | E-E | 2 | `feat/engine-turn-deadline` | Prazos no estado, `proximoPrazo`, `TEMPO_ESGOTADO` nas apostas | INA-01, INA-03, ARQ-08 (parte do `engine`) |
   | E-F | 2 | `feat/engine-leader-controls` | Eliminar, vencedor manual, remover, passar a liderança, espectadores | ELI-03, 05, 06, 07, INA-04, LID-01, LID-03 |
   | E-G | 3 | `feat/engine-vote` | Abrir votação, votar, prazo de 20 s, turno pausado; depende também da partida de teste 1 | INA-02, SALA-10, SALA-15 (custo da votação) |
   | E-H | 3 | `feat/engine-presence-leadership` | Turno de 10 s para quem caiu, `LIDER_OFFLINE`, `ASSUMIR_LIDERANCA`, verificação a cada 30 s | INA-05 (apostas), LID-02, ARQ-09 (parte do `engine`) |
   | E-I | 4 | `feat/engine-catalog` | Aprimoramento como dado, catálogo de fábrica, liga/desliga, lista congelada, preço em múltiplos | ARQ-05, CAT-01 a 13 (os dados), PERS-01, 05, 06, 08, 12, VEN-07 (preços) |
   | E-J | 4 | `feat/engine-shop-phase` | Fase de compras, comprar e não comprar, prazo, sigilo nas visões, revelação, lista de efeitos físicos; a propriedade de sigilo entra aqui | APR-01, 04, 05, 09, 11, 15, 16 (alvo na compra), 18, INA-01 e INA-05 (compras) |
   | E-K | 4 | `feat/engine-shop-resolution` | Resolução ao fechar as compras: escudo, sabotagem, reflexo, bloquear aumento, voto duplo, compras repetidas | EFE-03 a 09, 11, 12, APR-02, 10, 14, 16, 17 |
   | E-L | 4 | `feat/engine-settlement-effects` | Bônus e seguro na liquidação; a propriedade do dinheiro vira "só o bônus cria dinheiro" | EFE-01, 02, 10, APR-12, APR-13 (completa), VEN-07 (efeitos) |
   | E-M | 5 | `feat/engine-custom-upgrades` | Personalizados dentro de `CONFIGURAR_SALA`, físicos e financeiros, com esquema Zod compartilhado | PERS-02 a 04, 07, 09 a 11 |

   Isso resolve a parte do `engine` da névoa "Ordem dos aprimoramentos e dos efeitos" no Marco 4; a ordem do servidor e da interface fica com [Divisão do servidor e da interface em etapas](09-divisao-do-servidor-e-da-interface-em-etapas.md).
7. **Fila e versão do esquema:** as etapas do `engine` formam uma fila, cada uma dependendo da anterior, sem PRs do `engine` em paralelo, porque todas mexem no `Estado`, no esquema Zod e no gerador do fast-check. Toda PR que muda o formato do `Estado` sobe o `VERSAO_ESQUEMA` (decisão 8 de [Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md)), e isso entra no "Pronto quando".

Nenhum termo novo do domínio (`contexto` e os códigos de erro são detalhes de implementação); sem ADR, porque tudo é fácil de reverter.
